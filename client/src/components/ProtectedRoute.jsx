import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

const ProtectedRoute = () => {
    const admin = useAuthStore((state) => state.admin);
    const location = useLocation();

    if (!admin) {
        return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
    }
    return <Outlet />;
};

export default ProtectedRoute;
