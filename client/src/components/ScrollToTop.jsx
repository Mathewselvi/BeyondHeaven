import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { scrollToTop } from '../lib/smoothScroll';

/** Start each newly opened page at the top; Back / Forward keep the browser's behaviour. */
export default function ScrollToTop() {
    const { pathname } = useLocation();
    const navigationType = useNavigationType();

    useEffect(() => {
        if (navigationType !== 'POP') scrollToTop();
    }, [pathname, navigationType]);

    return null;
}
