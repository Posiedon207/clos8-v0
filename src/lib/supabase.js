import { createClient } from '@supabase/supabase-js';

// IMPORTANT: Replace these with your actual Supabase Project URL and Anon Key
// You can find these in your Supabase Dashboard -> Settings -> API
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'YOUR_SUPABASE_URL_HERE';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY_HERE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/* 
Required Database Tables and Schemas in Supabase:

1. Table: wardrobe_items
- id: uuid (primary key)
- type: text (e.g., 'Top', 'Bottom', 'Shoes')
- name: text
- img: text (URL of the image from Supabase Storage)
- color: text
- created_at: timestamp

2. Table: outfits
- id: uuid (primary key)
- title: text
- occasion: text
- weather: text
- rating: numeric
- img: text (URL of the outfit image)
- items: jsonb (array of wardrobe item IDs)
- is_saved: boolean
- created_at: timestamp
*/
