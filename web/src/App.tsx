import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Compose from "./pages/Compose";
import Data from "./pages/Data";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Matches from "./pages/Matches";
import Onboard from "./pages/Onboard";
import Startup from "./pages/Startup";
import Tracker from "./pages/Tracker";

function NotFound() {
  return (
    <div className="page-head">
      <h1>Not found.</h1>
      <Link className="button small" to="/">
        Go home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/onboard" element={<Onboard />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/startup/:id" element={<Startup />} />
          <Route path="/compose/:id" element={<Compose />} />
          <Route path="/tracker" element={<Tracker />} />
          <Route path="/data" element={<Data />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
