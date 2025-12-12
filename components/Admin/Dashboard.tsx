import React, { useEffect, useState } from 'react';
import { DataService } from '../../services/firebase';
import { MasterSlug } from '../../types';
import Button from '../Button';

interface DashboardProps {
  onSelectEvent: (slug: string) => void;
  onCreateEvent: (slug: string, name: string) => Promise<boolean>;
}

const Dashboard: React.FC<DashboardProps> = ({ onSelectEvent, onCreateEvent }) => {
  const [events, setEvents] = useState<MasterSlug[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // New Event State
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await DataService.getAllEvents();
      setEvents(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleDelete = async (slug: string) => {
    if(!confirm(`¿Seguro de eliminar el evento ${slug}? Esta acción es irreversible.`)) return;
    await DataService.deleteEvent(slug);
    loadEvents();
  };

  const handleCreate = async () => {
    if (!newName || !newSlug) return;
    setCreating(true);
    const success = await onCreateEvent(newSlug, newName);
    if (success) {
      setShowModal(false);
      setNewName('');
      setNewSlug('');
      loadEvents();
    } else {
        alert("El slug ya existe o hubo un error.");
    }
    setCreating(false);
  };

  // Auto-generate slug from name
  useEffect(() => {
     if(showModal && newName) {
         setNewSlug(newName.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''));
     }
  }, [newName, showModal]);

  return (
    <div className="max-w-5xl mx-auto p-6">
       <div className="flex justify-between items-center mb-8">
         <h1 className="text-3xl font-bold text-gray-800">Panel de Control GDC</h1>
         <Button variant="success" onClick={() => setShowModal(true)}>+ Nuevo Evento</Button>
       </div>

       {loading ? (
         <div className="text-center py-12 text-gray-500">Cargando eventos...</div>
       ) : events.length === 0 ? (
         <div className="text-center py-12 bg-white rounded shadow">
             <p className="text-gray-500 mb-4">No hay eventos creados.</p>
             <Button onClick={() => setShowModal(true)}>Crear el primero</Button>
         </div>
       ) : (
         <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Evento</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Slug (URL)</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {events.map(ev => (
                        <tr key={ev.slug} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ev.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ev.slug}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                                <a 
                                  href={`/?slug=${ev.slug}`} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="text-indigo-600 hover:text-indigo-900"
                                >
                                    Ver Pública ↗
                                </a>
                                <button 
                                  onClick={() => onSelectEvent(ev.slug)} 
                                  className="text-blue-600 hover:text-blue-900 font-bold"
                                >
                                    Editar
                                </button>
                                <button 
                                  onClick={() => handleDelete(ev.slug)} 
                                  className="text-red-600 hover:text-red-900"
                                >
                                    Eliminar
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
         </div>
       )}

       {/* Create Modal */}
       {showModal && (
           <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
               <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                   <h3 className="text-xl font-bold mb-4">Crear Nuevo Evento</h3>
                   <div className="space-y-4">
                       <div>
                           <label className="block text-sm font-bold text-gray-700">Nombre del Evento</label>
                           <input 
                              type="text" 
                              className="w-full mt-1 p-2 border rounded focus:ring-2 focus:ring-blue-500" 
                              value={newName} 
                              onChange={e => setNewName(e.target.value)}
                           />
                       </div>
                       <div>
                           <label className="block text-sm font-bold text-gray-700">Slug (URL)</label>
                           <input 
                              type="text" 
                              className="w-full mt-1 p-2 border rounded focus:ring-2 focus:ring-blue-500" 
                              value={newSlug} 
                              onChange={e => setNewSlug(e.target.value)}
                           />
                           <p className="text-xs text-gray-500 mt-1">Se usará en la URL: misitio.com/?slug={newSlug}</p>
                       </div>
                   </div>
                   <div className="mt-6 flex justify-end space-x-3">
                       <Button variant="secondary" onClick={() => setShowModal(false)}>Cancelar</Button>
                       <Button onClick={handleCreate} isLoading={creating}>Crear Evento</Button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};

export default Dashboard;