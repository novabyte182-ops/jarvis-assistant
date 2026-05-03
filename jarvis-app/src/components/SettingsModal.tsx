import { useState } from 'react';
import type { AppSettings } from '../lib/types';

interface Props {
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onClose: () => void;
}

export default function SettingsModal({ settings, onSave, onClose }: Props) {
  const [city, setCity] = useState(settings.city);
  const [country, setCountry] = useState(settings.country);
  const [method, setMethod] = useState(settings.method);

  const handleSave = () => {
    onSave({ city: city.trim() || 'Islamabad', country: country.trim().toUpperCase() || 'PK', method });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="settings-body">
          <div className="form-group">
            <label htmlFor="setting-city">City</label>
            <input id="setting-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Islamabad" />
          </div>
          <div className="form-group">
            <label htmlFor="setting-country">Country Code</label>
            <input id="setting-country" type="text" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="PK" maxLength={2} />
          </div>
          <div className="form-group">
            <label htmlFor="setting-method">Prayer Calculation Method</label>
            <select id="setting-method" value={method} onChange={(e) => setMethod(parseInt(e.target.value))}>
              <option value={1}>University of Islamic Sciences, Karachi</option>
              <option value={2}>Islamic Society of North America (ISNA)</option>
              <option value={3}>Muslim World League</option>
              <option value={4}>Umm Al-Qura University, Makkah</option>
              <option value={5}>Egyptian General Authority</option>
              <option value={7}>Institute of Geophysics, Tehran</option>
              <option value={8}>Gulf Region</option>
              <option value={9}>Kuwait</option>
              <option value={10}>Qatar</option>
              <option value={11}>Majlis Ugama Islam Singapura</option>
              <option value={14}>Jordan</option>
            </select>
          </div>
          <div className="form-actions">
            <button className="btn-primary" onClick={handleSave}>Save Settings</button>
          </div>
        </div>
      </div>
    </div>
  );
}
