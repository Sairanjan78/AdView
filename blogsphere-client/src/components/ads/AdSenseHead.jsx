import { useEffect } from 'react';
import { loadAdSenseScript } from '../../config/ads';

// The static shell already contains the account verification tag. The
// script loader checks for an existing copy before adding one.
const AdSenseHead = () => {
  useEffect(() => { loadAdSenseScript(); }, []);
  return null;
};

export default AdSenseHead;
