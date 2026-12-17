import React from 'react';
import { LuInfo } from 'react-icons/lu';
import './HealthDisclaimer.css';

export const HEALTH_DISCLAIMER =
  "This article is for general information on traditional uses and is not medical advice. Don't replace prescribed medicine; consult a qualified doctor before using any herb, especially if pregnant, diabetic or on blood thinners.";

/** Shown on every health-category article. */
const HealthDisclaimer = () => (
  <aside className="health-disclaimer" role="note" aria-label="Health disclaimer">
    <LuInfo className="health-disclaimer__icon" size={20} aria-hidden="true" />
    <p className="health-disclaimer__text"><strong>Health disclaimer:</strong> {HEALTH_DISCLAIMER}</p>
  </aside>
);

export default HealthDisclaimer;
