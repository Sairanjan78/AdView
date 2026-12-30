import React from 'react';
import { LuFeather } from 'react-icons/lu';
import { language, locale, localText } from '../../i18n/languages';
import { ui } from '../../i18n/labels';

export const homeLabel = `${language.brand} ${locale === 'en' ? 'home' : ui.home}`;
export const BrandName = () => <bdi className="notranslate" {...localText}>{language.brand}</bdi>;

const BrandMark = ({ className = '' }) => (
  <span className={`brand-mark notranslate ${className}`.trim()} translate="no">
    <span className="brand-mark__icon" aria-hidden="true"><LuFeather /></span>
    <span className="brand-mark__name"><BrandName /></span>
  </span>
);

export default BrandMark;
