import React, { useState } from 'react';
import Papa from 'papaparse';
import { EventConfig, Participant } from '../types';
import { generateCertificate } from '../services/pdfGenerator';
import Button from './Button';

interface PublicViewProps {
  config: EventConfig;
}

const PublicView: React.FC<PublicViewProps> = ({ config }) => {
  const [cedula, setCedula] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cedula.trim()) return;

    setLoading(true);
    setMessage(null);

    // Parse data on the fly (small datasets) or pre-parse. 
    // Given the constraints, we parse the config.csv_content string directly.
    Papa.parse(config.csv_content, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const data = results.data as Participant[];
        // Loose comparison for strings/numbers
        const participant = data.find(p => p.cedula?.toString().trim() === cedula.trim());

        if (participant) {
          try {
            setMessage({ type: 'success', text: `Encontrado: ${participant.nombre}. Generando PDF...` });
            await generateCertificate(participant, config);
            setMessage({ type: 'success', text: '¡Certificado descargado con éxito!' });
          } catch (error) {
            console.error(error);
            setMessage({ type: 'error', text: 'Error generando el PDF. Intenta nuevamente.' });
          }
        } else {
          setMessage({ type: 'error', text: 'Documento no encontrado en la base de datos.' });
        }
        setLoading(false);
      }
    });
  };

  // Load custom fonts for the landing page titles if needed
  React.useEffect(() => {
    if (config.font && (window as any).WebFont) {
       try {
         (window as any).WebFont.load({ google: { families: [config.font] } });
       } catch (e) {}
    }
  }, [config.font]);

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-4 transition-colors duration-500"
      style={{ backgroundColor: config.landing_bg_color }}
    >
      <div className="bg-white p-8 md:p-12 rounded-2xl shadow-2xl w-full max-w-lg text-center transform transition-all hover:scale-[1.01]">
        
        {config.landing_logo && (
          <img 
            src={config.landing_logo} 
            alt="Event Logo" 
            className="mx-auto mb-6 h-24 object-contain"
          />
        )}

        <h1 
          className="text-3xl md:text-4xl font-extrabold mb-4 text-purple-800 tracking-tight"
          style={{ fontFamily: config.font, color: '#5b21b6' }}
        >
          {config.landing_title}
        </h1>

        <p 
          className="text-gray-600 mb-8 text-lg leading-relaxed whitespace-pre-line"
          style={{ fontFamily: config.font }}
        >
          {config.landing_text}
        </p>

        <form onSubmit={handleSearch} className="text-left space-y-4">
          <div>
            <label 
              htmlFor="cedula" 
              className="block text-sm font-semibold text-gray-500 uppercase tracking-wider pl-1"
              style={{ fontFamily: config.font }}
            >
              {config.landing_input_label}
            </label>
            <input
              type="text"
              id="cedula"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              className="w-full p-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-purple-100 focus:border-purple-500 outline-none transition-all text-lg"
              placeholder="Ej: 1000123456"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 text-white font-bold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: config.landing_btn_color }}
          >
            {loading ? 'Procesando...' : config.landing_button_text}
          </button>
        </form>

        {message && (
          <div className={`mt-6 p-3 rounded font-medium text-sm ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {message.text}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-400">Powered by GDC Platform</p>
        </div>
      </div>
    </div>
  );
};

export default PublicView;