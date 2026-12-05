import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="app">
      <header className="top">
        <NavLink className="brand" to="/">
          Milo
        </NavLink>
        <nav className="nav" aria-label="Main">
          <NavLink to="/matches">Matches</NavLink>
          <NavLink to="/tracker">Tracker</NavLink>
          <NavLink to="/data">Data</NavLink>
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <footer className="foot">
        <span>Cold email for Indian startup jobs. Data from live ATS boards.</span>
      </footer>
    </div>
  );
}
