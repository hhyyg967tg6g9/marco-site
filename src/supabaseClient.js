import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://frckmbwuyhubhnhvbiyz.supabase.co';
const supabaseKey = 'sb_publishable_zZvYGP0O-8Usj9j-5AP8uQ_h-2GPiG4';

export const supabase = createClient(supabaseUrl, supabaseKey);
