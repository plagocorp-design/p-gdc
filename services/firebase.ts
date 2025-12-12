import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';
import { EventConfig, MasterSlug, DEFAULTS } from '../types';

const firebaseConfig = {
  apiKey: "AIzaSyAYTmN_jUv_91jkFIeEq7PCdta6PhnZc9E",
  authDomain: "p-gdc-co.firebaseapp.com",
  projectId: "p-gdc-co",
  storageBucket: "p-gdc-co.firebasestorage.app",
  messagingSenderId: "947606929758",
  appId: "1:947606929758:web:78de6562d3d1e844788fcf",
  measurementId: "G-4MLQ9EK1GY"
};

// Initialize only once
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();
const auth = firebase.auth();

export const ACCESS_CODE = '1065864538Dsjp';

export const AuthService = {
  async login(password: string): Promise<boolean> {
    if (password !== ACCESS_CODE) return false;
    try {
        await auth.signInAnonymously();
        return true;
    } catch (e) {
        console.error("Auth error", e);
        return false;
    }
  },
  getCurrentUser: () => auth.currentUser
};

export const DataService = {
  async getEventConfig(slug: string): Promise<EventConfig | null> {
    try {
        const snap = await db.collection('slugs').doc(slug).get();
        if (!snap.exists) return null;
        const data = snap.data();
        // Merge with defaults to ensure all fields exist
        return { ...DEFAULTS, ...data, slug } as EventConfig;
    } catch (error) {
        console.error("Error fetching config", error);
        return null;
    }
  },

  async saveEventConfig(slug: string, config: EventConfig): Promise<void> {
    await db.collection('slugs').doc(slug).set(config);
  },

  async getAllEvents(): Promise<MasterSlug[]> {
    const qs = await db.collection('master_slugs').get();
    return qs.docs.map(d => d.data() as MasterSlug);
  },

  async createEvent(slug: string, name: string): Promise<boolean> {
    const exists = await db.collection('slugs').doc(slug).get();
    if (exists.exists) return false;

    const newConfig: EventConfig = { ...DEFAULTS, title: name, slug };
    await db.collection('slugs').doc(slug).set(newConfig);
    await db.collection('master_slugs').doc(slug).set({ name, slug });
    return true;
  },

  async deleteEvent(slug: string): Promise<void> {
    await db.collection('master_slugs').doc(slug).delete();
    await db.collection('slugs').doc(slug).delete();
  },

  async renameEvent(oldSlug: string, newSlug: string, config: EventConfig): Promise<void> {
     // Create new
     const newConfig = { ...config, slug: newSlug };
     await this.saveEventConfig(newSlug, newConfig);
     await db.collection('master_slugs').doc(newSlug).set({ 
         name: config.landing_title || config.title, 
         slug: newSlug 
     });
     
     // Delete old
     await this.deleteEvent(oldSlug);
  }
};