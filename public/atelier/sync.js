import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0'

const STORAGE = {
  vehicles: 'redline-preview-vehicles',
  parts: 'redline-preview-ordered-parts',
  notifications: 'redline-preview-owner-notifications',
  reviewLink: 'redline-preview-google-review-link',
  managerHash: 'redline-preview-manager-password-hash',
}

function parseLocal(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function showStartupError(message) {
  document.querySelector('#main').innerHTML = `
    <section class="panel detail-card">
      <h1>Connexion à l’atelier impossible</h1>
      <p>${message}</p>
      <p>Vérifiez la configuration Supabase et la migration Redline, puis actualisez la page.</p>
      <a class="btn primary" href="/login">Retour à la connexion</a>
    </section>`
}

async function start() {
  document.querySelector('#main').innerHTML = '<div class="empty">Connexion à l’atelier…</div>'

  const configResponse = await fetch('/api/atelier-config', { cache: 'no-store' })
  if (!configResponse.ok) throw new Error('La configuration Supabase de Vercel est introuvable.')
  const config = await configResponse.json()
  if (!config.url || !config.anonKey) throw new Error('Les variables Supabase sont absentes de Vercel.')

  const client = createClient(config.url, config.anonKey)
  const { data: authData, error: authError } = await client.auth.getSession()
  if (authError) throw authError
  if (!authData.session) {
    window.location.replace('/login')
    return
  }

  const [stateResult, vehicleResult, detailResult, taskResult, conditionResult] = await Promise.all([
    client.from('redline_workshop_state').select('data').eq('id', 'main').maybeSingle(),
    client.from('vehicles').select('*').order('created_at', { ascending: true }),
    client.from('redline_vehicle_app_data').select('vehicle_id,data'),
    client.from('repair_tasks').select('*'),
    client.from('vehicle_conditions').select('*'),
  ])

  const failed = [stateResult, vehicleResult, detailResult, taskResult, conditionResult].find(result => result.error)
  if (failed) throw failed.error

  const savedState = stateResult.data?.data || {}
  const localVehicles = parseLocal(STORAGE.vehicles, [])
  const localById = new Map((Array.isArray(localVehicles) ? localVehicles : []).map(vehicle => [vehicle.id, vehicle]))
  const detailById = new Map((detailResult.data || []).map(row => [row.vehicle_id, row.data || {}]))
  const tasksById = new Map()
  for (const task of taskResult.data || []) {
    const current = tasksById.get(task.vehicle_id) || []
    current.push(task)
    tasksById.set(task.vehicle_id, current)
  }
  const conditionsById = new Map()
  for (const condition of conditionResult.data || []) {
    const current = conditionsById.get(condition.vehicle_id) || []
    current.push(condition)
    conditionsById.set(condition.vehicle_id, current)
  }

  const databaseVehicles = (vehicleResult.data || []).map(row => {
    const extra = detailById.get(row.id) || localById.get(row.id) || {}
    const tasks = tasksById.get(row.id) || []
    const conditions = conditionsById.get(row.id) || []
    const conditionNotes = conditions.map(item => `${item.zone}: ${item.observation}`).filter(Boolean).join(' · ')
    return {
      ...extra,
      id: row.id,
      plate: row.plate,
      brand: row.brand || extra.brand || '',
      model: row.model || extra.model || '',
      client: row.client_name || extra.client || '',
      phone: row.phone || extra.phone || '',
      mileage: row.mileage ?? extra.mileage ?? '',
      insurance: row.insurance || extra.insurance || '',
      claimNumber: row.claim_number || extra.claimNumber || '',
      entry: row.entry_date || extra.entry || '',
      plannedExit: row.planned_exit_date || extra.plannedExit || '',
      status: row.status || extra.status || 'En attente',
      work: extra.work || tasks.map(task => `${task.zone} — ${task.work}`).join(' · '),
      bodyRepairZones: extra.bodyRepairZones || tasks.map(task => task.zone),
      photos: extra.photos || conditions.map(item => item.photo_url).filter(Boolean),
      entryInspection: extra.entryInspection || {},
      inspectionNotes: extra.inspectionNotes || conditionNotes,
      stageWorkers: extra.stageWorkers || {},
      stageTimes: extra.stageTimes || [],
      notifications: extra.notifications || [],
    }
  })

  const databaseIds = new Set(databaseVehicles.map(vehicle => vehicle.id))
  const localOnlyVehicles = (Array.isArray(localVehicles) ? localVehicles : []).filter(vehicle =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(vehicle.id) && !databaseIds.has(vehicle.id)
  )
  const vehicles = [...databaseVehicles, ...localOnlyVehicles]

  localStorage.setItem(STORAGE.vehicles, JSON.stringify(vehicles))
  localStorage.setItem(STORAGE.parts, JSON.stringify(savedState.orderedParts || parseLocal(STORAGE.parts, [])))
  localStorage.setItem(STORAGE.notifications, JSON.stringify(savedState.ownerNotifications || parseLocal(STORAGE.notifications, [])))
  localStorage.setItem(STORAGE.reviewLink, savedState.reviewLink || localStorage.getItem(STORAGE.reviewLink) || '')
  if (savedState.managerPasswordHash) localStorage.setItem(STORAGE.managerHash, savedState.managerPasswordHash)

  window.redlineCloud = {
    client,
    knownVehicleIds: new Set(databaseVehicles.map(vehicle => vehicle.id)),
    initialVehicleSnapshots: new Map((detailResult.data || []).map(row => [row.vehicle_id, JSON.stringify({ ...row.data, id: row.vehicle_id })])),
    initialState: savedState,
  }

  await import('./app.js')
}

start().catch(error => {
  console.error('Redline startup failed:', error)
  showStartupError(error?.message || 'Une erreur est survenue pendant le chargement.')
})
