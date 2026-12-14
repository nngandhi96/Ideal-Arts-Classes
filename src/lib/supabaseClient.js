import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('your-project-id') &&
  supabaseUrl.startsWith('https://')
);

if (!isSupabaseConfigured) {
  console.warn(
    '⚠️ Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file or Vercel Environment Variables.'
  );
}

// Create Supabase Client instance (fallback to null client if not yet configured)
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

/**
 * ------------------------------------------------------------------
 * Ideal Arts Classes - Database & Auth Service Layer
 * ------------------------------------------------------------------
 */

export const authService = {
  async signUp({ email, password, fullName, phone, className = '12th' }) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          class_name: className
        }
      }
    });

    if (error) return { error };

    // Auto-create profile row if user created
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        phone,
        class_name: className,
        role: 'student'
      });
    }

    return { data, error: null };
  },

  async signIn({ email, password }) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    return await supabase.auth.signInWithPassword({ email, password });
  },

  async signInWithGoogle() {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    try {
      const isNative = Capacitor.isNativePlatform();
      const redirectTo = isNative
        ? 'com.idealartsclasses.app://auth/callback'
        : window.location.origin;

      const res = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true
        }
      });

      if (res.error) return res;

      if (res.data?.url) {
        if (isNative) {
          await Browser.open({ url: res.data.url });
          return { data: res.data };
        }
        try {
          await fetch(res.data.url, { method: 'HEAD', mode: 'no-cors' });
          window.location.href = res.data.url;
          return { data: res.data };
        } catch (netErr) {
          console.warn('Configured Supabase URL is unreachable or invalid (DNS error):', netErr);
          return { error: { message: 'Supabase URL is unreachable or invalid' } };
        }
      }
      return res;
    } catch (err) {
      console.warn('OAuth signIn exception:', err);
      return { error: err };
    }
  },

  async signInWithOtp({ email, phone }) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    if (email) {
      return await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true
        }
      });
    }
    return await supabase.auth.signInWithOtp({ phone });
  },

  async verifyOtp({ email, phone, token, type }) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    const otpType = type || (email ? 'email' : 'sms');
    const payload = { token, type: otpType };
    if (email) payload.email = email;
    if (phone) payload.phone = phone;
    return await supabase.auth.verifyOtp(payload);
  },

  async resendOtp({ email, phone, type = 'signup' }) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    if (email) {
      return await supabase.auth.resend({ type, email });
    }
    return await supabase.auth.signInWithOtp({ phone });
  },

  async resetPasswordForEmail(email) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    return await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });
  },

  async signOut() {
    if (!supabase) return { error: null };
    return await supabase.auth.signOut();
  },

  async getSession() {
    if (!supabase) return { data: { session: null }, error: null };
    return await supabase.auth.getSession();
  },

  onAuthStateChange(callback) {
    if (!supabase) return { data: { subscription: { unsubscribe: () => {} } } };
    return supabase.auth.onAuthStateChange(callback);
  }
};

export const liveClassService = {
  async getLiveClasses(classId = '12th') {
    if (!supabase) return { data: [], error: null };
    let query = supabase
      .from('live_classes')
      .select('*')
      .order('scheduled_at', { ascending: false });
    
    if (classId && classId !== 'all') {
      query = query.eq('class_id', classId);
    }
    
    return await query;
  },

  async getActiveLiveClass() {
    if (!supabase) return { data: null, error: null };
    const { data, error } = await supabase
      .from('live_classes')
      .select('*')
      .eq('is_live', true)
      .limit(1)
      .maybeSingle();

    return { data, error };
  },

  async createLiveClass(item) {
    if (!supabase) return { data: null, error: { message: 'Supabase not configured' } };
    return await supabase
      .from('live_classes')
      .insert([{
        title: item.title,
        title_hindi: item.title,
        class_id: item.classId || '12th',
        subject_id: item.subjectId || 'history',
        subject_name: item.subjectName || 'History',
        teacher_name: item.instructor || 'Prof. Anand Kumar',
        scheduled_at: new Date().toISOString(),
        is_live: item.status === 'live',
        meeting_link: item.streamUrl || null,
        badge_label: item.badge || 'LIVE',
        viewers_count: item.viewersCount || 150
      }])
      .select()
      .single();
  },

  async updateLiveClass(id, updates) {
    if (!supabase) return { data: null, error: { message: 'Supabase not configured' } };
    return await supabase
      .from('live_classes')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
  },

  async deleteLiveClass(id) {
    if (!supabase) return { error: { message: 'Supabase not configured' } };
    return await supabase
      .from('live_classes')
      .delete()
      .eq('id', id);
  }
};

export const studyMaterialService = {
  async getMaterials(classId = null, subjectId = null, mode = 'all') {
    if (!supabase) return { data: [], error: null };
    let query = supabase
      .from('study_materials')
      .select('*')
      .order('created_at', { ascending: false });

    if (classId && classId !== 'all') {
      query = query.eq('class_id', classId);
    }

    if (subjectId && subjectId !== 'All') {
      query = query.eq('subject_id', subjectId);
    }

    if (mode && mode !== 'all') {
      query = query.eq('mode', mode); // 'objective' or 'subjective'
    }

    return await query;
  },

  async uploadPdfFile(file) {
    if (!supabase) return { url: null, error: { message: 'Supabase not configured' } };
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `pdfs/${Date.now()}_${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('study-materials')
      .upload(filePath, file, {
        cacheControl: '3600',
        contentType: 'application/pdf',
        upsert: false
      });

    if (uploadError) {
      return { url: null, error: uploadError };
    }

    const { data: publicData } = supabase.storage
      .from('study-materials')
      .getPublicUrl(filePath);

    return { url: publicData?.publicUrl || null, error: null };
  },

  async createMaterial(note) {
    if (!supabase) return { data: null, error: { message: 'Supabase not configured' } };
    const modeMap = { objective: 'objective', subjective: 'subjective', all: 'both' };
    const pagesNum = parseInt(String(note.pages || '28').replace(/\D/g, ''), 10) || 28;

    return await supabase
      .from('study_materials')
      .insert([{
        title: note.title,
        title_hindi: note.title,
        class_id: note.classId || '12th',
        subject_id: note.subjectId || 'history',
        subject_name: note.subjectName || 'History',
        chapter_number: 1,
        chapter_name: note.subjectName || 'Chapter Notes',
        mode: modeMap[note.formatType] || 'both',
        format_type: note.formatType || 'all',
        file_url: note.fileUrl || note.driveUrl || '',
        author: note.author || 'Prof. Anand Kumar',
        file_size: note.fileSize || 'PDF',
        pages_count: pagesNum,
        badge_label: note.badge || 'VVI नोट्स',
        badge_color: note.badgeColor || '#0D9488',
        is_recorded_video: Boolean(note.isRecordedVideo),
        is_free: true
      }])
      .select()
      .single();
  },

  async deleteMaterial(id) {
    if (!supabase) return { error: { message: 'Supabase not configured' } };
    return await supabase
      .from('study_materials')
      .delete()
      .eq('id', id);
  }
};

export const profileService = {
  async getProfile(userId) {
    if (!supabase) return { data: null, error: null };
    return await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
  },

  async updateProfile(userId, updates) {
    if (!supabase) return { error: { message: 'Supabase is not configured' } };
    return await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId);
  }
};

export const announcementService = {
  async getAnnouncements(classId = 'all') {
    if (!supabase) return { data: [], error: null };
    let query = supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });

    if (classId && classId !== 'all') {
      query = query.or(`class_id.eq.${classId},class_id.eq.all`);
    }

    return await query;
  },

  async createAnnouncement(notice) {
    if (!supabase) return { data: null, error: { message: 'Supabase not configured' } };
    return await supabase
      .from('announcements')
      .insert([{
        title: notice.title,
        message: notice.content || notice.message || '',
        class_id: notice.classId || 'all',
        priority: notice.priority === 'urgent' ? 'urgent' : 'normal'
      }])
      .select()
      .single();
  },

  async deleteAnnouncement(id) {
    if (!supabase) return { error: { message: 'Supabase not configured' } };
    return await supabase
      .from('announcements')
      .delete()
      .eq('id', id);
  }
};
