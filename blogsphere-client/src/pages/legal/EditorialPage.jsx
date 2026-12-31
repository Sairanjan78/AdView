import React from 'react';
import { Link } from 'react-router-dom';
import LegalPage from './LegalPage';

const EditorialPage = () => (
  <LegalPage title="Editorial standards and corrections"
    description="How BlogSphere Mag checks recipes, event dates, health claims, sources, translations and corrections."
    intro="A reader should be able to trace a factual claim to its source, understand its limits and tell us when something needs correcting."
    lastUpdated="31 December 2026"
    sections={[
      { id: 'responsibility', title: 'Who is responsible?', body: <p>The byline identifies the writer. Sairanjan Biswal is the founder and editorial contact. Read <Link to="/about#author">about the author</Link>. We distinguish reporting from opinion and label sponsored material. Advertising does not determine our conclusions.</p> },
      { id: 'sources', title: 'How do we check a story?', body: <>
        <p>For events, we prefer the organiser’s dated programme and ticket conditions. For recipes, we identify the source and distinguish a reported method from a kitchen test. Costs are dated estimates or worked examples. Regional variations are welcome.</p>
        <p>We check that a source supports the statement being made. We favour original studies, public institutions and primary records. We monitor article links weekly. A blocked request alone is insufficient reason to remove a citation.</p></> },
      { id: 'health', title: 'How do we cover health?', body: <>
        <p>Health articles are educational. We label traditional uses, distinguish animal or laboratory findings from human evidence and look for limits such as small samples, short follow-up and differences between extracts and food. A change in a laboratory measurement does not establish a cure.</p>
        <p>We include safety cautions where relevant and do not advise replacing prescribed medicines. A source check is an editorial check. We identify a clinical reviewer and their qualifications only when that person has actually reviewed the article. Without that credit, assume no independent clinical review.</p>
        <p>For personal advice, speak with a qualified healthcare professional. For general information, see the <a href="https://www.nccih.nih.gov/health/using-dietary-supplements-wisely">NCCIH guide to supplements</a>.</p></> },
      { id: 'translations', title: 'How do we use automation?', body: <p>Software can help prepare drafts, check links, compress photographs and translate articles. The writer remains responsible for the published English text. For Indian languages we use AI4Bharat’s IndicTrans2 model (Gala and colleagues, 2023) and a separate translation tool for remaining text. Automatic translations can misstate names, quantities and safety advice. Refer to the English original and linked sources if wording is unclear. Never make a treatment decision from a translation.</p> },
      { id: 'corrections', title: 'How do I request a correction?', body: <>
        <p>Use the <Link to="/contact">contact form</Link>. Include the article address, the sentence or photo in question, the language you used and supporting evidence. Please leave out personal medical information.</p>
        <p>We prioritise potentially harmful errors, review the source, correct confirmed mistakes and add a dated note for material changes. Minor spelling and formatting corrections may be made without a note.</p></> }
    ]} />
);
export default EditorialPage;
