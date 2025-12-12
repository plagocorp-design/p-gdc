export interface Participant {
  nombre: string;
  cedula: string;
  [key: string]: string; // Allow flexible CSV columns
}

export interface EventConfig {
  title: string;
  slug: string;
  // Design
  nombre_x: number;
  nombre_y: number;
  cedula_x: number;
  cedula_y: number;
  font: string;
  font_size: number;
  color: string;
  bg_url: string; // Base64 or URL
  
  // Custom Font Data
  font_is_custom?: boolean;
  font_data_base64?: string | null;

  // Data
  csv_content: string;

  // Landing Page
  landing_title: string;
  landing_text: string;
  landing_btn_color: string;
  landing_bg_color: string;
  landing_logo: string;
  landing_input_label: string;
  landing_button_text: string;
}

export const DEFAULTS: EventConfig = {
  title: 'Evento Nuevo',
  slug: '',
  nombre_x: 148.5,
  nombre_y: 100,
  cedula_x: 148.5,
  cedula_y: 115,
  font: 'Helvetica',
  font_size: 24,
  color: '#000000',
  bg_url: 'https://via.placeholder.com/800x565/f0f0f0/808080?text=Carga+tu+Fondo+(A4)',
  csv_content: "nombre,cedula\nParticipante Prueba,100000000\n",
  landing_title: 'Descarga tu Certificado',
  landing_text: 'Por favor, ingresa tu número de documento para obtener tu certificado.',
  landing_btn_color: '#0ea5e9',
  landing_bg_color: '#f3f4f6',
  landing_logo: '',
  landing_input_label: 'Número de Identificación',
  landing_button_text: 'Buscar y Descargar Certificado',
};

export interface MasterSlug {
  name: string;
  slug: string;
}

export const AVAILABLE_FONTS = [
  'Helvetica', 'Times', 'Courier',
  'Roboto', 'Poppins', 'Montserrat', 'Lato', 'Open Sans', 'Nunito', 'Oswald', 'Inter', 'Merriweather'
];