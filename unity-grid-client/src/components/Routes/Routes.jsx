import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../shared/Navbar/Navbar';
import Footer from '../shared/Footer/Footer';
import { useCurrentUser } from '../../lib/useCurrentUser';

const Routes = () => {
    const { user, loading } = useCurrentUser();
    const { pathname } = useLocation();
    if (!loading && user && !['Admin', 'Department'].includes(user.role) && !user.profileCompleted && !['/login', '/register', '/complete-profile'].includes(pathname)) return <Navigate to="/complete-profile" replace />;
    const hideNavbar = ['/login', '/register', '/complete-profile'].includes(pathname);
    const hideFooter = ['/messages', '/login', '/register', '/complete-profile'].includes(pathname);
    return (
        <div>
            {!hideNavbar ? (
                <Navbar></Navbar>
            ) : (
                <div className="fixed top-4 left-4 z-40">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-xs backdrop-blur-md hover:bg-white dark:hover:bg-slate-800 transition"
                    >
                        <ArrowLeft size={14} />
                        <span>Home</span>
                    </Link>
                </div>
            )}
            <Outlet></Outlet>
            {!hideFooter && <Footer></Footer>}
        </div>
    );
};

export default Routes;
