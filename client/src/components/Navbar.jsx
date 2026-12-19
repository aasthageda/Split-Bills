import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <Link to="/groups" className="brand">
          <span className="brand-mark">₹</span>
          <span className="brand-text">Split Bills</span>
        </Link>

        {user && (
          <div className="navbar-user">
            <span className="user-pill" title={user.email}>
              {user.name}
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
