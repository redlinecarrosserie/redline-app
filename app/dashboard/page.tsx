'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

type Vehicle = {
  id: string
  plate: string
  brand: string | null
  model: string | null
  status: string
  planned_exit_date: string | null
}

export default function Dashboard() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    async function loadVehicles() {
      const { data } = await supabase
        .from('vehicles')
        .select('id, plate, brand, model, status, planned_exit_date')

      setVehicles(data || [])
      setLoading(false)
    }

    loadVehicles()
  }, [])

  const waiting = vehicles.filter(v => v.status === 'En attente').length
  const inProgress = vehicles.filter(v => v.status === 'En cours').length
  const painting = vehicles.filter(v => v.status === 'En peinture').length
  const finished = vehicles.filter(v => v.status === 'Terminé').length
  const upcoming = vehicles.filter(v => v.status === 'À venir').length

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="shell dashboard-shell">
      <button
        type="button"
        className={`sidebar-backdrop ${menuOpen ? 'is-visible' : ''}`}
        aria-label="Fermer le menu"
        onClick={closeMenu}
      />

      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="sidebar-heading">
          <strong>Menu atelier</strong>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Fermer le menu"
            onClick={closeMenu}
          >
            ×
          </button>
        </div>

        <nav className="nav">
          <Link className="active" href="/dashboard" onClick={closeMenu}>
            Accueil
          </Link>
          <Link href="/vehicles/new" onClick={closeMenu}>
            Nouveau véhicule
          </Link>
          <Link href="/search" onClick={closeMenu}>
            Recherche
          </Link>
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              ☰
            </button>

            <img
              className="header-logo"
              src="/logo-redline.png"
              alt="Redline Carrosserie"
            />

            <h1>Accueil</h1>
          </div>

          <Link className="btn btn-primary" href="/vehicles/new">
            + Nouveau véhicule
          </Link>
        </header>

        <section className="cards" aria-label="Véhicules par étape">
          <button
            type="button"
            className="card status-card"
            aria-pressed={selectedStatus === 'À venir'}
            onClick={() => setSelectedStatus('À venir')}
          >
            <span className="metric">{upcoming}</span>
            <span className="muted">À venir</span>
          </button>

          <button
            type="button"
            className="card status-card"
            aria-pressed={selectedStatus === 'En attente'}
            onClick={() => setSelectedStatus('En attente')}
          >
            <span className="metric">{waiting}</span>
            <span className="muted">En attente</span>
          </button>

          <button
            type="button"
            className="card status-card"
            aria-pressed={selectedStatus === 'En cours'}
            onClick={() => setSelectedStatus('En cours')}
          >
            <span className="metric">{inProgress}</span>
            <span className="muted">En cours</span>
          </button>

          <button
            type="button"
            className="card status-card"
            aria-pressed={selectedStatus === 'En peinture'}
            onClick={() => setSelectedStatus('En peinture')}
          >
            <span className="metric">{painting}</span>
            <span className="muted">En peinture</span>
          </button>

          <button
            type="button"
            className="card status-card"
            aria-pressed={selectedStatus === 'Terminé'}
            onClick={() => setSelectedStatus('Terminé')}
          >
            <span className="metric">{finished}</span>
            <span className="muted">Terminés</span>
          </button>
        </section>

        {selectedStatus && (
          <section className="card selected-status">
            <div className="section-heading">
              <h2>Véhicules — {selectedStatus}</h2>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedStatus(null)}
              >
                Tout afficher
              </button>
            </div>

            {vehicles.filter(v => v.status === selectedStatus).length === 0 ? (
              <p>Aucun véhicule dans cette étape.</p>
            ) : (
              vehicles
                .filter(v => v.status === selectedStatus)
                .map(v => (
                  <div className="vehicle-link-row" key={v.id}>
                    <Link href={`/vehicles/${v.id}`}>
                      <strong>{v.plate}</strong>
                      <span>{v.brand} {v.model}</span>
                    </Link>
                  </div>
                ))
            )}
          </section>
        )}

        <section className="card">
          <h2>Véhicules</h2>

          {loading ? (
            <p>Chargement...</p>
          ) : vehicles.length === 0 ? (
            <p>Aucun véhicule enregistré.</p>
          ) : (
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Immatriculation</th>
                    <th>Véhicule</th>
                    <th>Statut</th>
                    <th>Sortie prévue</th>
                  </tr>
                </thead>

                <tbody>
                  {vehicles.map(vehicle => (
                    <tr key={vehicle.id}>
                      <td>
                        <Link href={`/vehicles/${vehicle.id}`}>
                          <b>{vehicle.plate}</b>
                        </Link>
                      </td>
                      <td>{vehicle.brand} {vehicle.model}</td>
                      <td>
                        <span className="badge red">{vehicle.status}</span>
                      </td>
                      <td>
                        {vehicle.planned_exit_date
                          ? new Date(`${vehicle.planned_exit_date}T12:00:00`).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
