import React, { useState, useEffect, useRef } from 'react';
import Papa from 'papaparse';
import { EventConfig, AVAILABLE_FONTS } from '../../types';
import { DataService } from '../../services/firebase';
import Button from '../Button';

interface EventEditorProps {
  initialConfig: EventConfig;
  onBack: () => void;
}

const EventEditor: React.FC<EventEditorProps> = ({ initialConfig, onBack }) => {
  const [config, setConfig] = useState<EventConfig>(initialConfig);
  const [activeTab, setActiveTab] = useState<'design' | 'data' | 'landing'>('design');
  const [saving, setSaving] = useState(false);
  const [participantCount, setParticipantCount] = useState(0);

  // Parse CSV count on load
  useEffect(() => {
    const res = Papa.parse(config.csv_content, { header: true, skipEmptyLines: true });
    setParticipantCount(res.data.length);
  }, [config.csv_content]);

  // Handle Font Loading for Preview
  useEffect(() => {
    if (config.font_is_custom && config.font_data_base64) {
      // Create a style tag for custom font
      const style = document.createElement('style');
      style.textContent = `
        @font-face {
          font-family: '${config.font}';
          src: url(data:font/ttf;base64,${config.font_data_base64}) format('truetype');
        }
      `;
      document.head.appendChild(style);
      return () => { document.head.removeChild(style); };
    } else if ((window as any).WebFont) {
        try {
            (window as any).WebFont.load({ google: { families: [config.font] } });
        } catch(e) {}
    }
  }, [config.font, config.font_is_custom, config.font_data_base64]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await DataService.saveEventConfig(config.slug, config);
      alert('¡Guardado exitoso!');
    } catch (e) {
      alert('Error al guardar');
      console.error(e);
    }
    setSaving(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'bg' | 'font' | 'csv') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      
      if (type === 'bg') {
        setConfig(p => ({ ...p, bg_url: result }));
      } else if (type === 'csv') {
        setConfig(p => ({ ...p, csv_content: result })); // FileReader reads as text for csv
      } else if (type === 'font') {
        const base64 = result.split(',')[1];
        const fontName = file.name.split('.')[0];
        setConfig(p => ({ 
          ...p, 
          font: fontName,
          font_is_custom: true,
          font_data_base64: base64
        }));
      }
    };

    if (type === 'csv') {
      reader.readAsText(file);
    } else {
      reader.readAsDataURL(file);
    }
  };

  const updatePos = (key: keyof EventConfig, val: string) => {
    setConfig(p => ({ ...p, [key]: parseFloat(val) }));
  };

  // Preview Calculation
  // A4 Landscape is 297mm x 210mm
  const PDF_W = 297;
  const PDF_H = 210;

  const getPercentX = (mm: number) => (mm / PDF_W) * 100;
  const getPercentY = (mm: number) => (mm / PDF_H) * 100;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-gray-800">Editor: {config.title}</h2>
        <div className="space-x-3">
            <Button variant="secondary" onClick={onBack}>Volver</Button>
            <Button onClick={handleSave} isLoading={saving}>💾 Guardar Cambios</Button>
        </div>
      </div>

      <div className="flex space-x-4 mb-6">
        {['design', 'data', 'landing'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-4 py-2 font-medium capitalize border-b-2 transition-colors ${
              activeTab === tab ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'design' ? 'Diseño & Posición' : tab === 'data' ? 'Base de Datos' : 'Landing Page'}
          </button>
        ))}
      </div>

      {activeTab === 'design' && (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="space-y-6">
            <div className="p-4 bg-gray-50 rounded border">
              <label className="block text-sm font-bold mb-2">Imagen de Fondo (A4)</label>
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'bg')} className="w-full text-sm" />
            </div>

            <div className="p-4 bg-gray-50 rounded border space-y-4">
              <h3 className="font-bold text-gray-700">Tipografía</h3>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Fuente Google/Sistema</label>
                <select 
                  value={config.font_is_custom ? '' : config.font} 
                  onChange={(e) => setConfig({...config, font: e.target.value, font_is_custom: false})}
                  className="w-full p-2 border rounded"
                >
                  <option value="" disabled>Seleccionar...</option>
                  {AVAILABLE_FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">O Subir TTF/OTF</label>
                <input type="file" accept=".ttf,.otf" onChange={(e) => handleFileUpload(e, 'font')} className="w-full text-sm" />
                {config.font_is_custom && <span className="text-xs text-green-600">Fuente personalizada activa: {config.font}</span>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                 <div>
                    <label className="text-xs font-bold text-gray-500 uppercase">Tamaño (pt)</label>
                    <input type="number" value={config.font_size} onChange={e => setConfig({...config, font_size: parseInt(e.target.value)})} className="w-full p-2 border rounded"/>
                 </div>
                 <div>
                    <label className="text-xs font-bold text-gray-500 uppercase">Color</label>
                    <input type="color" value={config.color} onChange={e => setConfig({...config, color: e.target.value})} className="w-full h-10 border rounded cursor-pointer"/>
                 </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded border space-y-4">
               <h3 className="font-bold text-gray-700">Coordenadas (mm)</h3>
               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-xs font-bold mb-1">Nombre X</label>
                    <input type="number" value={config.nombre_x} onChange={e => updatePos('nombre_x', e.target.value)} className="w-full p-1 border rounded"/>
                    <input type="range" min="0" max={PDF_W} value={config.nombre_x} onChange={e => updatePos('nombre_x', e.target.value)} className="w-full"/>
                 </div>
                 <div>
                    <label className="block text-xs font-bold mb-1">Nombre Y</label>
                    <input type="number" value={config.nombre_y} onChange={e => updatePos('nombre_y', e.target.value)} className="w-full p-1 border rounded"/>
                    <input type="range" min="0" max={PDF_H} value={config.nombre_y} onChange={e => updatePos('nombre_y', e.target.value)} className="w-full"/>
                 </div>
                 <div>
                    <label className="block text-xs font-bold mb-1">Cédula X</label>
                    <input type="number" value={config.cedula_x} onChange={e => updatePos('cedula_x', e.target.value)} className="w-full p-1 border rounded"/>
                    <input type="range" min="0" max={PDF_W} value={config.cedula_x} onChange={e => updatePos('cedula_x', e.target.value)} className="w-full"/>
                 </div>
                 <div>
                    <label className="block text-xs font-bold mb-1">Cédula Y</label>
                    <input type="number" value={config.cedula_y} onChange={e => updatePos('cedula_y', e.target.value)} className="w-full p-1 border rounded"/>
                    <input type="range" min="0" max={PDF_H} value={config.cedula_y} onChange={e => updatePos('cedula_y', e.target.value)} className="w-full"/>
                 </div>
               </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="sticky top-6">
                <h3 className="font-bold text-gray-500 mb-2 text-center">Previsualización (Aproximada)</h3>
                <div className="relative w-full aspect-[1.414/1] bg-white border-2 border-dashed border-gray-300 shadow-xl overflow-hidden group">
                   {config.bg_url ? (
                       <img src={config.bg_url} className="w-full h-full object-contain pointer-events-none select-none" alt="Certificate Background" />
                   ) : (
                       <div className="w-full h-full flex items-center justify-center text-gray-400">Sin Imagen de Fondo</div>
                   )}
                   
                   {/* Overlay Text */}
                   <div 
                      className="absolute transform -translate-x-1/2 -translate-y-1/2 whitespace-nowrap pointer-events-none"
                      style={{
                          left: `${getPercentX(config.nombre_x)}%`,
                          top: `${getPercentY(config.nombre_y)}%`,
                          // Simplified visual font size for preview:
                          // Real PDF calc is complex in CSS. Using px approximation.
                          // Assuming container width ~ 800px. 297mm ~ 800px -> 1mm ~ 2.7px
                          // fontSize pt to px approx 1.33. 
                          // Let's just use inline style for font family and color.
                          fontFamily: config.font,
                          color: config.color,
                          fontSize: `${config.font_size}px`
                      }}
                   >
                       Nombre Participante
                   </div>

                   <div 
                      className="absolute transform -translate-x-1/2 -translate-y-1/2 whitespace-nowrap pointer-events-none"
                      style={{
                          left: `${getPercentX(config.cedula_x)}%`,
                          top: `${getPercentY(config.cedula_y)}%`,
                          fontFamily: config.font,
                          color: config.color,
                          fontSize: `${Math.round(config.font_size * 0.6)}px`
                      }}
                   >
                       {config.landing_input_label}: 123456789
                   </div>

                   {/* Grid lines for help */}
                   <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-10 transition-opacity" 
                        style={{backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '5% 5%'}}>
                   </div>
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center">La vista previa web puede diferir ligeramente del PDF final. Realiza una prueba real.</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'data' && (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg text-center">
                <h3 className="text-lg font-bold text-blue-800 mb-2">Base de Datos de Participantes</h3>
                <p className="mb-4">Sube un archivo CSV con las columnas <code>nombre</code> y <code>cedula</code>.</p>
                <input type="file" accept=".csv" onChange={(e) => handleFileUpload(e, 'csv')} className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100
                "/>
            </div>
            <div className="text-center">
                <p className="text-3xl font-bold text-gray-800">{participantCount}</p>
                <p className="text-gray-500">Registros cargados</p>
            </div>
            <div className="bg-gray-800 text-white p-4 rounded-lg overflow-x-auto text-xs font-mono">
                <p className="mb-2 text-gray-400">// Vista previa del contenido CSV raw:</p>
                {config.csv_content.slice(0, 500)}...
            </div>
        </div>
      )}

      {activeTab === 'landing' && (
          <div className="max-w-3xl mx-auto grid gap-6">
              <div className="grid md:grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-bold mb-1">Título Principal</label>
                    <input type="text" value={config.landing_title} onChange={e => setConfig({...config, landing_title: e.target.value})} className="w-full p-2 border rounded"/>
                 </div>
                 <div>
                    <label className="block text-sm font-bold mb-1">Logo URL</label>
                    <input type="text" value={config.landing_logo} onChange={e => setConfig({...config, landing_logo: e.target.value})} className="w-full p-2 border rounded"/>
                 </div>
                 <div>
                    <label className="block text-sm font-bold mb-1">Color Fondo</label>
                    <div className="flex items-center space-x-2">
                        <input type="color" value={config.landing_bg_color} onChange={e => setConfig({...config, landing_bg_color: e.target.value})} className="h-10 w-10 border rounded cursor-pointer"/>
                        <span className="text-sm text-gray-500">{config.landing_bg_color}</span>
                    </div>
                 </div>
                 <div>
                    <label className="block text-sm font-bold mb-1">Color Botón</label>
                    <div className="flex items-center space-x-2">
                        <input type="color" value={config.landing_btn_color} onChange={e => setConfig({...config, landing_btn_color: e.target.value})} className="h-10 w-10 border rounded cursor-pointer"/>
                        <span className="text-sm text-gray-500">{config.landing_btn_color}</span>
                    </div>
                 </div>
              </div>
              
              <div>
                  <label className="block text-sm font-bold mb-1">Texto Descripción</label>
                  <textarea rows={3} value={config.landing_text} onChange={e => setConfig({...config, landing_text: e.target.value})} className="w-full p-2 border rounded"></textarea>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-bold mb-1">Etiqueta Input</label>
                    <input type="text" value={config.landing_input_label} onChange={e => setConfig({...config, landing_input_label: e.target.value})} className="w-full p-2 border rounded"/>
                 </div>
                 <div>
                    <label className="block text-sm font-bold mb-1">Texto Botón</label>
                    <input type="text" value={config.landing_button_text} onChange={e => setConfig({...config, landing_button_text: e.target.value})} className="w-full p-2 border rounded"/>
                 </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default EventEditor;