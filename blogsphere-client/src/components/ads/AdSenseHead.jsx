import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { loadAdSenseScript } from '../../config/ads';

// The static shell already contains the account verification tag. The
// script loader checks for an existing copy before adding one.
const AdSenseHead = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!/^\/(write|login|register|forgot-password|reset-password|settings)(\/|$)/.test(pathname)) {
      loadAdSenseScript();
    }
  }, [pathname]);
  return null;
};

export default AdSenseHead;
