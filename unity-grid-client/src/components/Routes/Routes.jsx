import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Navbar from '../shared/Navbar/Navbar';
import Footer from '../shared/Footer/Footer';
import { useCurrentUser } from '../../lib/useCurrentUser';

const Routes = () => {
    const { user, loading } = useCurrentUser();
    const { pathname } = useLocation();
    if (!loading && user && !['Admin', 'Department'].includes(user.role) && !user.profileCompleted && !['/login', '/register', '/complete-profile'].includes(pathname)) return <Navigate to="/complete-profile" replace />;
    return (
        <div>
            <Navbar></Navbar>
            <Outlet></Outlet>
            <Footer></Footer>
        </div>
    );
};

export default Routes;
