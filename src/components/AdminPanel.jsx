import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Lock, Radio, BookOpen, Bell, Users, 
  Trophy, Plus, Trash2, Edit3, CheckCircle, AlertCircle, 
  ArrowLeft, Search, Eye, Filter, Calendar, Clock, 
  Video, FileText, Download, Phone, Sparkles, Check, 
  ChevronRight, RefreshCw, X, HardDrive, Play, Square,
  Layers, Target, PenTool, ExternalLink, UserCheck,
  UploadCloud, FileCheck, Link2
} from 'lucide-react';
import { 
  CLASSES_CONFIG, 
  SUBJECTS_BY_CLASS, 
  LIVE_CLASSES_CONFIG, 
  STUDY_MATERIALS,
  getClassDisplayName,
  getClassStreamDisplayName,
  getSubjectDisplayName
} from '../data/curriculumData';
import { translations } from '../data/translations';
import { isSupabaseConfigured, liveClassService, announcementService, studyMaterialService } from '../lib/supabaseClient';

export function AdminPanel({ 
  onBackToApp, 
  language = 'en', 
  onSelectLanguage,
  onStartLiveFromAdmin 
}) {
  const t = translations[language] || translations.en;
  const adminT = t.admin || translations.en.admin;

  // 1. PIN Security Gate State
  const [isUnlocked, setIsUnlocked] = useState(() => {
    return sessionStorage.getItem('ideal_admin_unlocked') === 'true';
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // 2. Active Tab State ('overview' | 'live' | 'notes' | 'notices' | 'students' | 'toppers')
  const [activeTab, setActiveTab] = useState('overview');
  const [filterClass, setFilterClass] = useState('all');

  // Smart Board 1-Click Broadcaster States
  const [boardClass, setBoardClass] = useState('12th');
  const [boardSubject, setBoardSubject] = useState('History (इतिहास)');
  const [boardTitle, setBoardTitle] = useState('बिहार बोर्ड 2026: हड़प्पा सभ्यता डिजिटल बोर्ड स्पेशल लाइव क्लास');
  const [boardTeacher, setBoardTeacher] = useState('Prof. Anand Kumar');
  const [boardStreamType, setBoardStreamType] = useState('youtube'); // 'youtube' | 'obs'
  const [boardYoutubeUrl, setBoardYoutubeUrl] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [boardAutoRecord, setBoardAutoRecord] = useState(true);
  const [copiedKey, setCopiedKey] = useState(false);

  // 3. Modals State
  const [showAddLiveModal, setShowAddLiveModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [showAddNoticeModal, setShowAddNoticeModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [showAddTopperModal, setShowAddTopperModal] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // PDF Upload Modal Form States
  const [noteUploadType, setNoteUploadType] = useState('file'); // 'file' | 'link'
  const [selectedNoteFile, setSelectedNoteFile] = useState(null);
  const [noteModalClass, setNoteModalClass] = useState('12th');
  const [noteModalSubject, setNoteModalSubject] = useState('history');
  const [customSubjectText, setCustomSubjectText] = useState('');
  const [noteTitleInput, setNoteTitleInput] = useState('');
  const [noteFileSizeInput, setNoteFileSizeInput] = useState('6.5');
  const [notePagesInput, setNotePagesInput] = useState('28');
  const [noteCategoryBadge, setNoteCategoryBadge] = useState('objective');
  const [noteDriveUrl, setNoteDriveUrl] = useState('');
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);

  // 4. Data States with LocalStorage Persistence
  const [liveClassesList, setLiveClassesList] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_live');
      return saved ? JSON.parse(saved) : LIVE_CLASSES_CONFIG;
    } catch {
      return LIVE_CLASSES_CONFIG;
    }
  });

  const [notesList, setNotesList] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_notes');
      return saved ? JSON.parse(saved) : STUDY_MATERIALS;
    } catch {
      return STUDY_MATERIALS;
    }
  });

  const [noticesList, setNoticesList] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_notices');
      return saved ? JSON.parse(saved) : [
        {
          id: 'not-1',
          classId: '12th',
          title: 'बिहार बोर्ड 2026: मॉडल प्रश्न पत्र एवं OMR टेस्ट सीरीज़ जारी',
          content: 'सभी 12वीं कला संकाय के छात्र लाइब्रेरी सेक्शन से 50-अंकों वाले VVI वस्तुनिष्ठ प्रश्न पत्र डाउनलोड करें।',
          priority: 'urgent',
          date: 'Today, 11:30 AM',
          badge: 'परीक्षा सूचना'
        },
        {
          id: 'not-2',
          classId: 'all',
          title: 'रविवार विशेष: इतिहास एवं राजनीति विज्ञान महा-मैराथन',
          content: 'रविवार सुबह 10:00 बजे से 4 घंटे की नॉन-स्टॉप लाइव क्लास आयोजित की जाएगी।',
          priority: 'normal',
          date: 'Yesterday',
          badge: 'लाइव क्लास'
        }
      ];
    } catch {
      return [];
    }
  });

  const [studentsList, setStudentsList] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_students');
      return saved ? JSON.parse(saved) : [
        { id: 'std-1', name: 'Nandan', rollNo: 'IAC-2026-088', phone: '9876543210', classId: '12th', attendance: '96%', score: '91.4%', fees: 'paid' },
        { id: 'std-2', name: 'Pooja Kumari', rollNo: 'IAC-2026-012', phone: '9876543211', classId: '12th', attendance: '98%', score: '94.2%', fees: 'paid' },
        { id: 'std-3', name: 'Amit Kumar', rollNo: 'IAC-2026-045', phone: '9876543212', classId: '12th', attendance: '92%', score: '88.6%', fees: 'paid' },
        { id: 'std-4', name: 'Khushi Mishra', rollNo: 'IAC-2026-094', phone: '9876543213', classId: '11th', attendance: '95%', score: '89.0%', fees: 'paid' },
        { id: 'std-5', name: 'Rahul Jha', rollNo: 'IAC-2026-102', phone: '9876543214', classId: '10th', attendance: '88%', score: '82.5%', fees: 'pending' },
        { id: 'std-6', name: 'Sneha Patel', rollNo: 'IAC-2026-118', phone: '9876543215', classId: '8th', attendance: '94%', score: '86.0%', fees: 'paid' }
      ];
    } catch {
      return [];
    }
  });

  const [toppersList, setToppersList] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_toppers');
      return saved ? JSON.parse(saved) : [
        { id: 'top-1', name: 'पूजा कुमारी', score: '458/500', rank: 'जिला प्रथम (District Rank 1)', classId: '12th', year: '2024-25', badge: '🥇 91.6%' },
        { id: 'top-2', name: 'अमित कुमार', score: '446/500', rank: 'State Top 10', classId: '12th', year: '2024-25', badge: '🥈 89.2%' },
        { id: 'top-3', name: 'खुशी मिश्रा', score: '442/500', rank: 'इतिहास 96/100', classId: '12th', year: '2024-25', badge: '🥉 88.4%' }
      ];
    } catch {
      return [];
    }
  });

  // Save changes to localStorage
  useEffect(() => {
    try { localStorage.setItem('ideal_admin_live', JSON.stringify(liveClassesList)); } catch {}
  }, [liveClassesList]);

  useEffect(() => {
    try { localStorage.setItem('ideal_admin_notes', JSON.stringify(notesList)); } catch {}
  }, [notesList]);

  useEffect(() => {
    try { localStorage.setItem('ideal_admin_notices', JSON.stringify(noticesList)); } catch {}
  }, [noticesList]);

  useEffect(() => {
    try { localStorage.setItem('ideal_admin_students', JSON.stringify(studentsList)); } catch {}
  }, [studentsList]);

  useEffect(() => {
    try { localStorage.setItem('ideal_admin_toppers', JSON.stringify(toppersList)); } catch {}
  }, [toppersList]);

  // Initial sync from Supabase so Admin sees live DB state across devices
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let isMounted = true;
    async function syncFromSupabase() {
      try {
        const [notesRes, liveRes, noticesRes] = await Promise.all([
          studyMaterialService.getMaterials('all'),
          liveClassService.getLiveClasses('all'),
          announcementService.getAnnouncements('all')
        ]);

        if (!isMounted) return;

        if (notesRes?.data && notesRes.data.length > 0) {
          const mappedNotes = notesRes.data.map(n => ({
            id: n.id,
            classId: n.class_id,
            subjectId: n.subject_id,
            subjectName: n.subject_name || n.chapter_name || n.subject_id,
            title: n.title_hindi || n.title,
            pages: `${n.pages_count || 24} Pages`,
            fileSize: n.file_size || 'PDF',
            author: n.author || 'Prof. Anand Kumar',
            formatType: n.format_type || (n.mode === 'both' ? 'all' : n.mode) || 'all',
            badge: n.badge_label || 'VVI नोट्स',
            badgeColor: n.badge_color || '#0D9488',
            fileUrl: n.file_url || null,
            isRecordedVideo: Boolean(n.is_recorded_video),
            fromSupabase: true
          }));
          setNotesList(prev => {
            const dbIds = new Set(mappedNotes.map(x => x.id));
            const localOnly = prev.filter(x => !dbIds.has(x.id) && !x.fromSupabase);
            return [...mappedNotes, ...localOnly];
          });
        }

        if (liveRes?.data && liveRes.data.length > 0) {
          const mappedLive = liveRes.data.map(c => ({
            id: c.id,
            classId: c.class_id,
            subjectId: c.subject_id,
            subjectName: c.subject_name,
            title: c.title_hindi || c.title,
            instructor: c.teacher_name,
            instructorRole: 'Faculty',
            time: c.is_live ? (language === 'hi' ? 'अभी लाइव' : 'LIVE NOW') : 'Scheduled',
            status: c.is_live ? 'live' : 'upcoming',
            badge: c.badge_label || (c.is_live ? '🔴 LIVE' : 'SCHEDULED'),
            badgeColor: c.is_live ? '#EF4444' : '#2563EB',
            viewersCount: c.viewers_count || 120,
            streamUrl: c.meeting_link || '',
            fromSupabase: true
          }));
          setLiveClassesList(prev => {
            const dbIds = new Set(mappedLive.map(x => x.id));
            const localOnly = prev.filter(x => !dbIds.has(x.id) && !x.fromSupabase);
            return [...mappedLive, ...localOnly];
          });
        }

        if (noticesRes?.data && noticesRes.data.length > 0) {
          const mappedNotices = noticesRes.data.map(a => ({
            id: a.id,
            classId: a.class_id || 'all',
            title: a.title,
            content: a.message,
            priority: a.priority || 'normal',
            date: a.created_at ? new Date(a.created_at).toLocaleDateString('en-IN') : 'Recent',
            badge: a.priority === 'urgent' ? 'महत्वपूर्ण' : 'सूचना',
            fromSupabase: true
          }));
          setNoticesList(prev => {
            const dbIds = new Set(mappedNotices.map(x => x.id));
            const localOnly = prev.filter(x => !dbIds.has(x.id) && !x.fromSupabase);
            return [...mappedNotices, ...localOnly];
          });
        }
      } catch (err) {
        console.warn('Supabase admin sync skipped:', err);
      }
    }
    syncFromSupabase();
    return () => { isMounted = false; };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // PIN Unlock Verification
  const handlePinSubmit = (e) => {
    e?.preventDefault();
    if (pinInput === '1234') {
      setIsUnlocked(true);
      sessionStorage.setItem('ideal_admin_unlocked', 'true');
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  const handleDemoUnlock = () => {
    setIsUnlocked(true);
    sessionStorage.setItem('ideal_admin_unlocked', 'true');
  };

  // Copy Stream Key Helper
  const handleCopyStreamKey = () => {
    navigator.clipboard?.writeText('iac-live-board-2026');
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
    showToast(language === 'hi' ? 'OBS Stream Key कॉपी हो गई!' : 'OBS Stream Key Copied!');
  };

  // Launch Smart Board Live Broadcast
  const handleLaunchSmartBoardLive = async (e) => {
    e?.preventDefault();
    const newLiveId = 'live-board-' + Date.now();
    const liveItem = {
      id: newLiveId,
      classId: boardClass,
      subjectId: boardSubject.toLowerCase().replace(/[^a-z]/g, '') || 'history',
      subjectName: boardSubject,
      title: boardTitle,
      instructor: boardTeacher,
      instructorRole: 'Head Faculty',
      time: language === 'hi' ? 'अभी लाइव शुरू हुआ' : 'Live Stream Started',
      status: 'live',
      badge: language === 'hi' ? '🔴 स्मार्ट बोर्ड LIVE' : '🔴 SMART BOARD LIVE',
      badgeColor: '#EF4444',
      viewersCount: Math.floor(Math.random() * 80) + 180,
      streamType: boardStreamType,
      streamUrl: boardStreamType === 'youtube' ? boardYoutubeUrl : 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      autoRecord: boardAutoRecord
    };

    const liveNotice = {
      id: 'not-' + Date.now(),
      classId: boardClass,
      title: `🔴 ${boardSubject}: डिजिटल बोर्ड लाइव क्लास शुरू हो चुकी है!`,
      content: `${boardTitle} - शिक्षक ${boardTeacher} द्वारा डिजिटल बोर्ड से लाइव प्रसारण शुरू हो गया है। तुरंत जुड़ें।`,
      priority: 'urgent',
      date: 'Just now',
      badge: '🔴 लाइव प्रसारण'
    };

    if (isSupabaseConfigured) {
      try {
        const [{ data: dbLive }, { data: dbNotice }] = await Promise.all([
          liveClassService.createLiveClass(liveItem),
          announcementService.createAnnouncement(liveNotice)
        ]);
        if (dbLive?.id) {
          liveItem.id = dbLive.id;
          liveItem.fromSupabase = true;
        }
        if (dbNotice?.id) {
          liveNotice.id = dbNotice.id;
          liveNotice.fromSupabase = true;
        }
      } catch (err) {
        console.warn('Supabase live broadcast sync fallback:', err);
      }
    }

    setLiveClassesList(prev => [liveItem, ...prev]);
    setNoticesList(prev => [liveNotice, ...prev]);

    showToast(language === 'hi' ? 'डिजिटल बोर्ड लाइव क्लास शुरू हो गई! छात्रों को सूचना भेज दी गई।' : 'Live stream started & students notified!');

    if (onStartLiveFromAdmin) {
      setTimeout(() => {
        onStartLiveFromAdmin(liveItem);
      }, 500);
    }
  };

  // Live Toggle Action (with Auto-Recording to Library)
  const toggleLiveStatus = async (classId) => {
    let completedItem = null;
    let toggledIsLive = false;
    setLiveClassesList(prev => prev.map(item => {
      if (item.id === classId) {
        const isNowLive = item.status !== 'live';
        toggledIsLive = isNowLive;
        const updated = {
          ...item,
          status: isNowLive ? 'live' : 'completed',
          time: isNowLive 
            ? (language === 'hi' ? 'अभी लाइव शुरू हुआ' : 'Live Stream Started') 
            : (language === 'hi' ? 'सत्र समाप्त • रिकॉर्डेड उपलब्ध' : 'Session Ended • Recorded'),
          badge: isNowLive 
            ? (language === 'hi' ? '🔴 लाइव प्रसारण' : '🔴 LIVE NOW') 
            : (language === 'hi' ? '📹 रिकॉर्डेड' : 'Recorded')
        };
        if (!isNowLive) {
          completedItem = updated;
        }
        return updated;
      }
      return item;
    }));

    if (isSupabaseConfigured && /^[0-9a-f-]{36}$/i.test(String(classId))) {
      try {
        await liveClassService.updateLiveClass(classId, { is_live: toggledIsLive });
      } catch (err) {
        console.warn('Supabase live status update skipped:', err);
      }
    }

    // If session ended, auto-record to notes list so students can watch in Library
    if (completedItem && completedItem.autoRecord !== false) {
      const newRecordedMaterial = {
        id: 'rec-' + Date.now(),
        classId: completedItem.classId || '12th',
        subjectId: completedItem.subjectId || 'history',
        subjectName: completedItem.subjectName || completedItem.title,
        title: `${language === 'hi' ? '[रिकॉर्डेड क्लास]' : '[Recorded Class]'} ${completedItem.title}`,
        author: completedItem.instructor || 'Prof. Anand Kumar',
        pages: language === 'hi' ? 'लाइव रिकॉर्डिंग (60 Mins)' : 'Full Session Recording (60m)',
        fileSize: '1080p HD',
        formatType: completedItem.formatType || 'all',
        badge: language === 'hi' ? '📹 रिकॉर्डेड वीडियो' : '📹 Recorded Video',
        badgeColor: '#EF4444',
        isRecordedVideo: true,
        streamUrl: completedItem.streamUrl || '',
        fileUrl: completedItem.streamUrl || ''
      };
      if (isSupabaseConfigured) {
        try {
          const { data: dbRec } = await studyMaterialService.createMaterial(newRecordedMaterial);
          if (dbRec?.id) {
            newRecordedMaterial.id = dbRec.id;
            newRecordedMaterial.fromSupabase = true;
          }
        } catch (err) {}
      }
      setNotesList(prev => [newRecordedMaterial, ...prev]);
      showToast(language === 'hi' ? 'लाइव क्लास समाप्त हुई और रिकॉर्डिंग लाइब्रेरी में सेव हो गई!' : 'Live session ended & saved to Library recordings!');
    } else {
      showToast(adminT.savedSuccess);
    }
  };

  const deleteLiveClass = async (id) => {
    if (confirm(adminT.deleteConfirm)) {
      if (isSupabaseConfigured && /^[0-9a-f-]{36}$/i.test(String(id))) {
        try { await liveClassService.deleteLiveClass(id); } catch {}
      }
      setLiveClassesList(prev => prev.filter(c => c.id !== id));
      showToast(adminT.savedSuccess);
    }
  };

  const deleteNote = async (id) => {
    if (confirm(adminT.deleteConfirm)) {
      if (isSupabaseConfigured && /^[0-9a-f-]{36}$/i.test(String(id))) {
        try { await studyMaterialService.deleteMaterial(id); } catch {}
      }
      setNotesList(prev => prev.filter(n => n.id !== id));
      showToast(adminT.savedSuccess);
    }
  };

  const deleteNotice = async (id) => {
    if (confirm(adminT.deleteConfirm)) {
      if (isSupabaseConfigured && /^[0-9a-f-]{36}$/i.test(String(id))) {
        try { await announcementService.deleteAnnouncement(id); } catch {}
      }
      setNoticesList(prev => prev.filter(n => n.id !== id));
      showToast(adminT.savedSuccess);
    }
  };

  /* ---------------- PIN LOCK SCREEN ---------------- */
  if (!isUnlocked) {
    return (
      <div style={{
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px',
        background: 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)',
        color: '#FFFFFF'
      }}>
        <div style={{
          width: '100%',
          maxWidth: 380,
          background: 'var(--bg-surface)',
          borderRadius: 20,
          padding: '28px 24px',
          boxShadow: 'var(--shadow-xl)',
          border: '1.5px solid rgba(13, 148, 136, 0.3)',
          textAlign: 'center',
          color: 'var(--text-primary)'
        }}>
          <div style={{
            width: 60,
            height: 60,
            borderRadius: '50%',
            background: 'rgba(13, 148, 136, 0.15)',
            border: '2px solid var(--color-accent-teal)',
            color: 'var(--color-accent-teal)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 8px 20px rgba(13, 148, 136, 0.25)'
          }}>
            <Lock size={26} />
          </div>

          <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 6px' }}>
            {adminT.pinTitle}
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.5 }}>
            {adminT.pinSub}
          </p>

          <form onSubmit={handlePinSubmit}>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              marginBottom: 16
            }}>
              <input
                type="password"
                maxLength="4"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                autoFocus
                style={{
                  width: 140,
                  fontSize: 28,
                  fontWeight: 800,
                  textAlign: 'center',
                  letterSpacing: '0.4em',
                  padding: '10px 14px',
                  borderRadius: 14,
                  border: pinError ? '2px solid #EF4444' : '2px solid var(--color-accent-teal)',
                  background: 'var(--bg-surface-subtle)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  boxShadow: 'var(--shadow-xs)'
                }}
              />
            </div>

            {pinError && (
              <div style={{
                color: '#EF4444',
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4
              }}>
                <AlertCircle size={14} />
                <span>{adminT.incorrectPin}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', padding: '12px', borderRadius: 12, fontSize: 14, fontWeight: 700, marginBottom: 10 }}
            >
              <ShieldCheck size={16} />
              <span>{adminT.unlockBtn}</span>
            </button>
          </form>

          <button
            onClick={handleDemoUnlock}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: 12,
              background: 'var(--color-accent-teal-tint)',
              border: '1px dashed var(--color-accent-teal)',
              color: 'var(--color-accent-teal)',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              marginBottom: 16
            }}
          >
            ⚡ {adminT.quickDemoUnlock}
          </button>

          <button
            onClick={onBackToApp}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <ArrowLeft size={14} />
            <span>{adminT.switchStudentView}</span>
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- MAIN ADMIN DASHBOARD ---------------- */
  return (
    <div style={{
      minHeight: '100%',
      padding: '16px 16px 80px',
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
      background: 'var(--bg-app)'
    }}>
      
      {/* 1. Admin Top Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--bg-surface)',
        padding: '10px 14px',
        borderRadius: 14,
        border: '1.5px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-xs)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={onBackToApp}
            style={{
              background: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              padding: '6px 10px',
              color: 'var(--text-primary)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
            title="Return to Student View"
          >
            <ArrowLeft size={14} />
            <span>{language === 'hi' ? 'छात्र ऐप' : 'Student App'}</span>
          </button>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>
                {adminT.panelTitle}
              </span>
              <span style={{
                fontSize: 9,
                fontWeight: 800,
                color: '#FFFFFF',
                background: 'linear-gradient(135deg, #0D9488 0%, #115E59 100%)',
                padding: '1px 6px',
                borderRadius: 4
              }}>
                ADMIN
              </span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
              {adminT.panelBadge}
            </div>
          </div>
        </div>

        {/* Quick Language Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            onClick={() => onSelectLanguage && onSelectLanguage(language === 'en' ? 'hi' : 'en')}
            style={{
              background: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              padding: '5px 8px',
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--color-accent-teal)',
              cursor: 'pointer'
            }}
          >
            {language === 'en' ? '🇮🇳 हिन्दी' : '🇬🇧 EN'}
          </button>
        </div>
      </div>

      {/* 2. Admin Module Navigation Tabs */}
      <div style={{
        display: 'flex',
        gap: 6,
        overflowX: 'auto',
        paddingBottom: 2,
        scrollbarWidth: 'none'
      }}>
        {[
          { id: 'overview', label: adminT.tabOverview, icon: ShieldCheck, count: null },
          { id: 'live', label: adminT.tabLive, icon: Radio, count: liveClassesList.filter(c => c.status === 'live').length || null, isLiveDot: true },
          { id: 'notes', label: adminT.tabNotes, icon: BookOpen, count: notesList.length },
          { id: 'notices', label: adminT.tabNotices, icon: Bell, count: noticesList.length },
          { id: 'students', label: adminT.tabStudents, icon: Users, count: studentsList.length },
          { id: 'toppers', label: adminT.tabToppers, icon: Trophy, count: toppersList.length }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                whiteSpace: 'nowrap',
                padding: '7px 12px',
                borderRadius: 10,
                border: isActive ? '1.5px solid var(--color-accent-teal)' : '1px solid var(--border-subtle)',
                background: isActive ? 'var(--color-accent-teal)' : 'var(--bg-surface)',
                color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 2px 8px rgba(13, 148, 136, 0.25)' : 'none'
              }}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span style={{
                  fontSize: 9,
                  fontWeight: 800,
                  background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-surface-subtle)',
                  color: isActive ? '#FFFFFF' : 'var(--text-primary)',
                  padding: '1px 5px',
                  borderRadius: 9999
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Class Filter Bar (for Live, Notes, and Students) */}
      {(activeTab === 'live' || activeTab === 'notes' || activeTab === 'students') && (
        <div style={{
          display: 'flex',
          gap: 5,
          overflowX: 'auto',
          paddingBottom: 2,
          scrollbarWidth: 'none'
        }}>
          <button
            onClick={() => setFilterClass('all')}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: filterClass === 'all' ? '1.5px solid var(--color-accent-teal)' : '1px solid var(--border-subtle)',
              background: filterClass === 'all' ? 'var(--color-accent-teal-tint)' : 'var(--bg-surface)',
              color: filterClass === 'all' ? 'var(--color-accent-teal)' : 'var(--text-secondary)',
              fontSize: 10,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {t.common.all}
          </button>
          {CLASSES_CONFIG.map(cls => (
            <button
              key={cls.id}
              onClick={() => setFilterClass(cls.id)}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                border: filterClass === cls.id ? '1.5px solid var(--color-accent-teal)' : '1px solid var(--border-subtle)',
                background: filterClass === cls.id ? 'var(--color-accent-teal-tint)' : 'var(--bg-surface)',
                color: filterClass === cls.id ? 'var(--color-accent-teal)' : 'var(--text-secondary)',
                fontSize: 10,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {getClassDisplayName(cls, language)}
            </button>
          ))}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 1: OVERVIEW DASHBOARD */}
      {/* ========================================================= */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          
          {/* Key Metric 4-Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            
            {/* Stat 1 */}
            <div className="art-card" style={{ padding: '14px', borderLeft: '4px solid #0D9488' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {adminT.totalStudents}
                </span>
                <Users size={16} color="#0D9488" />
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)' }}>
                {studentsList.length + 1414}
              </div>
              <span style={{ fontSize: 10, color: '#059669', fontWeight: 700 }}>
                ↑ +42 this week
              </span>
            </div>

            {/* Stat 2 */}
            <div className="art-card" style={{ padding: '14px', borderLeft: '4px solid #EF4444' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {adminT.activeLive}
                </span>
                <Radio size={16} color="#EF4444" />
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#EF4444' }}>
                {liveClassesList.filter(c => c.status === 'live').length} Active
              </div>
              <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                {liveClassesList.length} Scheduled
              </span>
            </div>

            {/* Stat 3 */}
            <div className="art-card" style={{ padding: '14px', borderLeft: '4px solid #2563EB' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {adminT.totalNotes}
                </span>
                <BookOpen size={16} color="#2563EB" />
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)' }}>
                {notesList.length} PDFs
              </div>
              <span style={{ fontSize: 10, color: '#2563EB', fontWeight: 700 }}>
                100% Bihar Board Syllabus
              </span>
            </div>

            {/* Stat 4 */}
            <div className="art-card" style={{ padding: '14px', borderLeft: '4px solid #F59E0B' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {adminT.avgAttendance}
                </span>
                <Trophy size={16} color="#F59E0B" />
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)' }}>
                94.8%
              </div>
              <span style={{ fontSize: 10, color: '#059669', fontWeight: 700 }}>
                Top Student Engagement
              </span>
            </div>

          </div>

          {/* Quick Admin Actions Row */}
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
              {language === 'hi' ? 'त्वरित प्रशासनिक कार्य' : 'Quick Actions'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              <button
                onClick={() => setShowAddLiveModal(true)}
                className="btn-primary"
                style={{ padding: '10px 12px', borderRadius: 10, fontSize: 12, justifyContent: 'center' }}
              >
                <Radio size={14} />
                <span>{adminT.scheduleLiveBtn}</span>
              </button>

              <button
                onClick={() => setShowAddNoteModal(true)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1.5px solid var(--color-accent-teal)',
                  background: 'var(--color-accent-teal-tint)',
                  color: 'var(--color-accent-teal)',
                  fontWeight: 700,
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                <FileText size={14} />
                <span>{adminT.uploadNoteBtn}</span>
              </button>

              <button
                onClick={() => setShowAddNoticeModal(true)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                <Bell size={14} />
                <span>{adminT.postNoticeBtn}</span>
              </button>

              <button
                onClick={() => setShowAddStudentModal(true)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontWeight: 700,
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                <Users size={14} />
                <span>{adminT.addStudentBtn}</span>
              </button>
            </div>
          </div>

          {/* Broadcast Live Banner Simulator */}
          <div style={{
            background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
            borderRadius: 16,
            padding: '14px 16px',
            color: '#FFFFFF',
            border: '1px solid rgba(13, 148, 136, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} />
                <span style={{ fontSize: 11, fontWeight: 700, color: '#2DD4BF' }}>
                  {language === 'hi' ? 'शिक्षक नियंत्रण कक्ष' : 'Faculty Broadcast Center'}
                </span>
              </div>
              <h4 style={{ fontSize: 13, fontWeight: 800, margin: 0 }}>
                {language === 'hi' ? 'लाइव क्लासरूम ब्रॉडकास्ट' : 'Studio Broadcast Console'}
              </h4>
              <p style={{ fontSize: 11, color: '#94A3B8', margin: '2px 0 0' }}>
                {language === 'hi' ? 'एक क्लिक से छात्रों को लाइव नोटिफिकेशन भेजें' : 'Broadcast immediate lecture alerts to enrolled students'}
              </p>
            </div>

            <button
              onClick={() => setActiveTab('live')}
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: 11, borderRadius: 8 }}
            >
              <span>{language === 'hi' ? 'प्रसारण देखें' : 'Manage Stream'}</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Recent Enrolled Students Preview */}
          <div className="art-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {language === 'hi' ? 'हाल में नामांकित छात्र' : 'Recently Enrolled Students'}
              </h4>
              <button
                onClick={() => setActiveTab('students')}
                style={{ background: 'none', border: 'none', color: 'var(--color-accent-teal)', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
              >
                {t.common.viewAll} ({studentsList.length})
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {studentsList.slice(0, 4).map(st => (
                <div key={st.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 0',
                  borderBottom: '1px solid var(--border-subtle)',
                  fontSize: 11
                }}>
                  <div>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{st.name}</span>
                    <span style={{ color: 'var(--text-secondary)', marginLeft: 6 }}>({st.rollNo})</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 9,
                      fontWeight: 700,
                      background: 'var(--color-accent-teal-tint)',
                      color: 'var(--color-accent-teal)',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}>
                      Class {st.classId}
                    </span>
                    <span style={{
                      fontSize: 9,
                      fontWeight: 700,
                      background: st.fees === 'paid' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      color: st.fees === 'paid' ? '#059669' : '#EF4444',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}>
                      {st.fees.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: LIVE CLASSES MANAGER */}
      {/* ========================================================= */}
      {activeTab === 'live' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {adminT.tabLive} ({liveClassesList.length})
              </h3>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                {language === 'hi' ? 'लाइव प्रसारण शुरू करें या नई क्लास शेड्यूल करें' : 'Toggle live broadcasting or schedule upcoming sessions'}
              </p>
            </div>

            <button
              onClick={() => setShowAddLiveModal(true)}
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: 11, borderRadius: 8 }}
            >
              <Plus size={14} />
              <span>{adminT.scheduleLiveBtn}</span>
            </button>
          </div>

          {/* ========================================================= */}
          {/* SMART / DIGITAL BOARD 1-CLICK LIVE STUDIO BROADCASTER */}
          {/* ========================================================= */}
          <div style={{
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            border: '2px solid rgba(239, 68, 68, 0.4)',
            borderRadius: 16,
            padding: '16px',
            color: '#FFFFFF',
            boxShadow: '0 8px 24px rgba(239, 68, 68, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: '#EF4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  boxShadow: '0 0 12px rgba(239, 68, 68, 0.6)'
                }}>
                  <Radio size={18} />
                </div>
                <div>
                  <h4 style={{ fontSize: 14, fontWeight: 800, margin: 0, color: '#FFFFFF' }}>
                    {language === 'hi' ? '🖥️ स्मार्ट बोर्ड 1-क्लिक लाइव स्टूडियो' : '🖥️ Smart Board 1-Click Live Studio'}
                  </h4>
                  <span style={{ fontSize: 10, color: '#94A3B8' }}>
                    {language === 'hi' ? 'डिजिटल बोर्ड से लाइव क्लास लें और ऑटोमैटिक रिकॉर्ड करें' : 'Stream live from Digital Board / OBS with auto-recording'}
                  </span>
                </div>
              </div>

              <span style={{
                fontSize: 9,
                fontWeight: 800,
                background: 'rgba(239, 68, 68, 0.2)',
                color: '#F87171',
                padding: '2px 8px',
                borderRadius: 9999,
                border: '1px solid rgba(239, 68, 68, 0.4)'
              }}>
                OBS / YOUTUBE READY
              </span>
            </div>

            {/* Stream Mode Switch: YouTube Unlisted vs OBS RTMP */}
            <div style={{
              display: 'flex',
              background: 'rgba(255, 255, 255, 0.08)',
              padding: 3,
              borderRadius: 10,
              gap: 4
            }}>
              <button
                type="button"
                onClick={() => setBoardStreamType('youtube')}
                style={{
                  flex: 1,
                  padding: '6px',
                  borderRadius: 7,
                  border: 'none',
                  background: boardStreamType === 'youtube' ? '#EF4444' : 'transparent',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                🔴 YouTube Unlisted ({language === 'hi' ? 'मुफ़्त & ऑटो-रिकॉर्ड' : 'Free & Auto-Save'})
              </button>
              <button
                type="button"
                onClick={() => setBoardStreamType('obs')}
                style={{
                  flex: 1,
                  padding: '6px',
                  borderRadius: 7,
                  border: 'none',
                  background: boardStreamType === 'obs' ? 'var(--color-accent-teal)' : 'transparent',
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                📡 OBS Studio Key ({language === 'hi' ? 'सीधा RTMP' : 'Direct RTMP'})
              </button>
            </div>

            {/* Inputs Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: 10, color: '#94A3B8', fontWeight: 600, display: 'block', marginBottom: 2 }}>
                  {language === 'hi' ? 'कक्षा (Class)' : 'Class'}
                </label>
                <select
                  value={boardClass}
                  onChange={(e) => setBoardClass(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 8,
                    padding: '6px 8px',
                    color: '#FFFFFF',
                    fontSize: 11,
                    outline: 'none'
                  }}
                >
                  {CLASSES_CONFIG.map(c => (
                    <option key={c.id} value={c.id} style={{ background: '#1E293B', color: '#FFF' }}>
                      {getClassDisplayName(c, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 10, color: '#94A3B8', fontWeight: 600, display: 'block', marginBottom: 2 }}>
                  {language === 'hi' ? 'विषय (Subject)' : 'Subject'}
                </label>
                <input
                  type="text"
                  value={boardSubject}
                  onChange={(e) => setBoardSubject(e.target.value)}
                  placeholder="e.g. History (इतिहास)"
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 8,
                    padding: '6px 8px',
                    color: '#FFFFFF',
                    fontSize: 11,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: 10, color: '#94A3B8', fontWeight: 600, display: 'block', marginBottom: 2 }}>
                {language === 'hi' ? 'क्लास का टॉपिक / शीर्षक' : 'Lecture Title'}
              </label>
              <input
                type="text"
                value={boardTitle}
                onChange={(e) => setBoardTitle(e.target.value)}
                placeholder="e.g. 50 VVI MCQ Live Session"
                style={{
                  width: '100%',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 8,
                  padding: '6px 8px',
                  color: '#FFFFFF',
                  fontSize: 11,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Stream Specific Configuration Box */}
            {boardStreamType === 'youtube' ? (
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                padding: '10px',
                borderRadius: 10,
                border: '1px solid rgba(239, 68, 68, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: 10, color: '#FCA5A5', fontWeight: 700 }}>
                    {language === 'hi' ? 'यूट्यूब लाइव लिंक (Unlisted YouTube Stream Link)' : 'YouTube Stream URL / Video ID'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setBoardYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')}
                    style={{ background: 'none', border: 'none', color: '#2DD4BF', fontSize: 9, cursor: 'pointer', fontWeight: 700 }}
                  >
                    {language === 'hi' ? 'डेमो लिंक भरें' : 'Use Demo Link'}
                  </button>
                </div>
                <input
                  type="text"
                  value={boardYoutubeUrl}
                  onChange={(e) => setBoardYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/live/... or https://youtu.be/..."
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: 6,
                    padding: '6px 8px',
                    color: '#FFFFFF',
                    fontSize: 11,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <span style={{ fontSize: 9, color: '#94A3B8' }}>
                  💡 {language === 'hi' ? 'यूट्यूब पर Unlisted लाइव शुरू करें और लिंक यहाँ डालें। क्लास खत्म होने पर वीडियो खुद सेव हो जाएगी।' : 'Schedule Unlisted live on YouTube studio & paste link here. Automatically records to Library.'}
                </span>
              </div>
            ) : (
              <div style={{
                background: 'rgba(0, 0, 0, 0.3)',
                padding: '10px',
                borderRadius: 10,
                border: '1px solid rgba(45, 212, 191, 0.3)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}>
                <div>
                  <div style={{ fontSize: 10, color: '#94A3B8' }}>RTMP Server:</div>
                  <code style={{ fontSize: 10, color: '#2DD4BF', wordBreak: 'break-all' }}>rtmp://live.idealartsclasses.com/app</code>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255, 255, 255, 0.06)', padding: '6px 8px', borderRadius: 6 }}>
                  <div>
                    <div style={{ fontSize: 9, color: '#94A3B8' }}>OBS Stream Key:</div>
                    <code style={{ fontSize: 11, color: '#FFFFFF', fontWeight: 700 }}>iac-live-board-2026</code>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyStreamKey}
                    style={{
                      background: copiedKey ? '#10B981' : 'var(--color-accent-teal)',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: 6,
                      padding: '4px 8px',
                      fontSize: 10,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {copiedKey ? '✓ Copied' : '📋 Copy Key'}
                  </button>
                </div>
                <span style={{ fontSize: 9, color: '#94A3B8' }}>
                  💡 {language === 'hi' ? 'डिजिटल बोर्ड पर OBS में Stream Key डालकर "Start Streaming" दबाएँ।' : 'Paste Key in OBS Studio on Smart Board and click Start Streaming.'}
                </span>
              </div>
            )}

            {/* Auto Record Checkbox */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 0' }}>
              <input
                type="checkbox"
                id="boardAutoRecord"
                checked={boardAutoRecord}
                onChange={(e) => setBoardAutoRecord(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#10B981' }}
              />
              <label htmlFor="boardAutoRecord" style={{ fontSize: 11, color: '#E2E8F0', fontWeight: 600, cursor: 'pointer' }}>
                {language === 'hi' ? '✅ क्लास समाप्त होते ही लाइब्रेरी में ऑटो-रिकॉर्ड (Auto-Save Recording) करें' : 'Auto-record and save to Library when live session ends'}
              </label>
            </div>

            {/* Launch Button */}
            <button
              type="button"
              onClick={handleLaunchSmartBoardLive}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                color: '#FFFFFF',
                border: 'none',
                padding: '11px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)'
              }}
            >
              <Radio size={16} />
              <span>{language === 'hi' ? '🔴 डिजिटल बोर्ड से लाइव शुरू करें (Go Live Now)' : '🔴 Go Live on Smart Board Now'}</span>
            </button>
          </div>

          {/* List of live classes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {liveClassesList
              .filter(c => filterClass === 'all' || c.classId === filterClass)
              .map(clsItem => {
                const isLiveNow = clsItem.status === 'live';
                return (
                  <div
                    key={clsItem.id}
                    className="art-card"
                    style={{
                      padding: '14px',
                      borderRadius: 14,
                      border: isLiveNow ? '1.5px solid #EF4444' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{
                          fontSize: 9,
                          fontWeight: 800,
                          background: isLiveNow ? '#EF4444' : 'var(--bg-surface-subtle)',
                          color: isLiveNow ? '#FFFFFF' : 'var(--text-primary)',
                          padding: '2px 8px',
                          borderRadius: 9999,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4
                        }}>
                          {isLiveNow && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#FFFFFF' }} />}
                          {clsItem.badge || (isLiveNow ? '🔴 LIVE' : 'SCHEDULED')}
                        </span>

                        <span style={{
                          fontSize: 9,
                          fontWeight: 700,
                          background: 'var(--color-accent-teal-tint)',
                          color: 'var(--color-accent-teal)',
                          padding: '2px 6px',
                          borderRadius: 4
                        }}>
                          Class {clsItem.classId}
                        </span>

                        <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                          {clsItem.time}
                        </span>
                      </div>

                      <button
                        onClick={() => deleteLiveClass(clsItem.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-tertiary)',
                          cursor: 'pointer',
                          padding: 4
                        }}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div>
                      <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', margin: 0, lineHeight: 1.3 }}>
                        {clsItem.title}
                      </h4>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                        👨‍🏫 {clsItem.instructor} ({clsItem.instructorRole || 'Faculty'})
                      </div>
                      {clsItem.streamUrl && (
                        <div style={{ fontSize: 10, color: 'var(--color-accent-teal)', fontWeight: 600, marginTop: 3 }}>
                          🔗 {clsItem.streamUrl.includes('youtu') ? 'YouTube Unlisted Stream' : 'Digital Board Stream Connected'}
                        </div>
                      )}
                    </div>

                    {/* Action button row: Preview Live / Go Live / End Live */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-subtle)',
                      gap: 8
                    }}>
                      <div style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>
                        {clsItem.viewersCount ? `${clsItem.viewersCount} active viewers` : 'Ready to stream'}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {onStartLiveFromAdmin && (
                          <button
                            type="button"
                            onClick={() => onStartLiveFromAdmin(clsItem)}
                            style={{
                              background: 'var(--bg-surface-subtle)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--border-subtle)',
                              padding: '6px 10px',
                              borderRadius: 8,
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                            title="Preview student live screen"
                          >
                            <Eye size={12} />
                            <span>{language === 'hi' ? 'प्रीव्यू' : 'Preview'}</span>
                          </button>
                        )}

                        <button
                          onClick={() => toggleLiveStatus(clsItem.id)}
                          style={{
                            background: isLiveNow ? '#EF4444' : 'var(--color-accent-teal)',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: 8,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          {isLiveNow ? <Square size={12} fill="#FFF" /> : <Play size={12} fill="#FFF" />}
                          <span>{isLiveNow ? (language === 'hi' ? 'समाप्त & सेव करें' : 'End & Auto-Save') : adminT.goLiveNow}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: NOTES & PDF LIBRARY MANAGER */}
      {/* ========================================================= */}
      {activeTab === 'notes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {adminT.tabNotes} ({notesList.length})
              </h3>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                {language === 'hi' ? 'हस्तलिखित नोट्स एवं VVI सेट्स प्रबंधित करें' : 'Upload and manage student downloadable PDFs'}
              </p>
            </div>

            <button
              onClick={() => setShowAddNoteModal(true)}
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: 11, borderRadius: 8 }}
            >
              <Plus size={14} />
              <span>{adminT.uploadNoteBtn}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {notesList
              .filter(n => filterClass === 'all' || n.classId === filterClass)
              .map(note => (
                <div
                  key={note.id}
                  className="art-card"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      background: 'rgba(13, 148, 136, 0.1)',
                      color: 'var(--color-accent-teal)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <FileText size={18} />
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span style={{
                          fontSize: 9,
                          fontWeight: 700,
                          background: 'var(--color-accent-teal-tint)',
                          color: 'var(--color-accent-teal)',
                          padding: '1px 5px',
                          borderRadius: 4
                        }}>
                          Class {note.classId}
                        </span>
                        <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                          {note.subjectName}
                        </span>
                      </div>
                      <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', margin: 0, lineHeight: 1.3 }}>
                        {note.title}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 3 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>
                          {note.pages || '24 Pages'} • {note.fileSize || 'PDF'} • {note.author}
                        </span>
                        {(note.fileUrl || note.driveUrl) && (
                          <a 
                            href={note.fileUrl || note.driveUrl}
                            target="_blank" 
                            rel="noopener noreferrer"
                            style={{ 
                              fontSize: 10, 
                              color: 'var(--color-accent-teal)', 
                              fontWeight: 700, 
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              background: 'var(--color-accent-teal-tint)',
                              padding: '1px 6px',
                              borderRadius: 4
                            }}
                          >
                            <ExternalLink size={10} />
                            <span>{note.driveUrl ? 'Drive लिंक' : 'PDF देखें'}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteNote(note.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-tertiary)',
                      cursor: 'pointer',
                      padding: 4
                    }}
                    title="Delete Note"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: ANNOUNCEMENTS & NOTICES */}
      {/* ========================================================= */}
      {activeTab === 'notices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {adminT.tabNotices} ({noticesList.length})
              </h3>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                {language === 'hi' ? 'छात्रों को परीक्षा व बैच सूचनाएं प्रसारित करें' : 'Broadcast official notices and exam announcements'}
              </p>
            </div>

            <button
              onClick={() => setShowAddNoticeModal(true)}
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: 11, borderRadius: 8 }}
            >
              <Plus size={14} />
              <span>{adminT.postNoticeBtn}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {noticesList.map(notice => (
              <div
                key={notice.id}
                className="art-card"
                style={{
                  padding: '14px',
                  borderRadius: 14,
                  borderLeft: notice.priority === 'urgent' ? '4px solid #EF4444' : '4px solid var(--color-accent-teal)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 9,
                      fontWeight: 800,
                      background: notice.priority === 'urgent' ? 'rgba(239, 68, 68, 0.1)' : 'var(--color-accent-teal-tint)',
                      color: notice.priority === 'urgent' ? '#EF4444' : 'var(--color-accent-teal)',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}>
                      {notice.badge || 'NOTICE'}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                      Target: {notice.classId === 'all' ? 'All Classes' : `Class ${notice.classId}`}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{notice.date}</span>
                    <button
                      onClick={() => deleteNotice(notice.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: 2 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  {notice.title}
                </h4>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0 }}>
                  {notice.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 5: STUDENTS DIRECTORY */}
      {/* ========================================================= */}
      {activeTab === 'students' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {adminT.tabStudents} ({studentsList.length})
              </h3>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                {language === 'hi' ? 'नामांकित छात्र सूची, उपस्थिति एवं शुल्क स्थिति' : 'Student profiles, attendance and fee records'}
              </p>
            </div>

            <button
              onClick={() => setShowAddStudentModal(true)}
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: 11, borderRadius: 8 }}
            >
              <Plus size={14} />
              <span>{adminT.addStudentBtn}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {studentsList
              .filter(s => filterClass === 'all' || s.classId === filterClass)
              .map(student => (
                <div
                  key={student.id}
                  className="art-card"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0D9488 0%, #115E59 100%)',
                      color: '#FFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 13
                    }}>
                      {student.name.split(' ').map(n => n[0]).join('')}
                    </div>

                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                          {student.name}
                        </span>
                        <span style={{
                          fontSize: 9,
                          fontWeight: 700,
                          background: 'var(--color-accent-teal-tint)',
                          color: 'var(--color-accent-teal)',
                          padding: '1px 5px',
                          borderRadius: 4
                        }}>
                          Class {student.classId}
                        </span>
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>
                        Roll: {student.rollNo} • 📞 {student.phone}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      fontSize: 9,
                      fontWeight: 800,
                      background: student.fees === 'paid' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      color: student.fees === 'paid' ? '#059669' : '#EF4444',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}>
                      {student.fees.toUpperCase()}
                    </span>
                    <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 3 }}>
                      Att: {student.attendance}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 6: TOPPERS SHOWCASE MANAGER */}
      {/* ========================================================= */}
      {activeTab === 'toppers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {adminT.tabToppers} ({toppersList.length})
              </h3>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                {language === 'hi' ? 'संस्थान के बोर्ड परीक्षा टॉपर छात्रों की सूची' : 'Manage yearly Bihar Board Arts rank holders'}
              </p>
            </div>

            <button
              onClick={() => setShowAddTopperModal(true)}
              className="btn-primary"
              style={{ padding: '8px 12px', fontSize: 11, borderRadius: 8 }}
            >
              <Plus size={14} />
              <span>{language === 'hi' ? '+ नया टॉपर जोड़ें' : '+ Add Topper'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {toppersList.map(topper => (
              <div
                key={topper.id}
                className="art-card"
                style={{
                  padding: '14px',
                  borderRadius: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: '#F59E0B',
                    color: '#FFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Trophy size={20} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {topper.name}
                      </span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#059669' }}>
                        {topper.badge}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--color-accent-teal)', fontWeight: 800, marginTop: 2 }}>
                      {topper.score} • {topper.rank}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setToppersList(prev => prev.filter(t => t.id !== topper.id));
                    showToast(adminT.savedSuccess);
                  }}
                  style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: SCHEDULE LIVE CLASS */}
      {/* ========================================================= */}
      {showAddLiveModal && (
        <ModalWrapper onClose={() => setShowAddLiveModal(false)} title={language === 'hi' ? 'नई लाइव क्लास शेड्यूल करें' : 'Schedule New Live Class'}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const isLiveNow = fd.get('goLiveNow') === 'on';
            const newClass = {
              id: 'live-' + Date.now(),
              classId: fd.get('classId') || '12th',
              subjectId: (fd.get('subject') || 'history').toLowerCase().replace(/[^a-z]/g, ''),
              subjectName: fd.get('subject') || 'History',
              title: fd.get('title'),
              instructor: fd.get('instructor') || 'Prof. Anand Kumar',
              instructorRole: fd.get('role') || 'Senior Faculty',
              time: isLiveNow ? (language === 'hi' ? 'अभी लाइव शुरू हुआ' : 'Started just now') : (fd.get('time') || 'Today 06:00 PM'),
              formatType: fd.get('formatType') || 'objective',
              status: isLiveNow ? 'live' : 'upcoming',
              badge: isLiveNow ? (language === 'hi' ? '🔴 लाइव प्रसारण' : '🔴 LIVE NOW') : 'SCHEDULED',
              badgeColor: isLiveNow ? '#EF4444' : '#2563EB',
              viewersCount: isLiveNow ? 195 : 0,
              streamType: fd.get('streamType') || 'youtube',
              streamUrl: fd.get('streamUrl') || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              autoRecord: fd.get('autoRecord') === 'on'
            };

            if (isSupabaseConfigured) {
              try {
                const { data: dbLive } = await liveClassService.createLiveClass(newClass);
                if (dbLive?.id) {
                  newClass.id = dbLive.id;
                  newClass.fromSupabase = true;
                }
              } catch (err) {}
            }

            setLiveClassesList(prev => [newClass, ...prev]);

            if (isLiveNow) {
              const liveNotice = {
                id: 'not-' + Date.now(),
                classId: newClass.classId,
                title: `🔴 ${newClass.subjectName}: लाइव क्लास शुरू हो चुकी है!`,
                content: `${newClass.title} - शिक्षक ${newClass.instructor} द्वारा लाइव क्लास शुरू हो गई है।`,
                priority: 'urgent',
                date: 'Just now',
                badge: '🔴 लाइव प्रसारण'
              };
              if (isSupabaseConfigured) {
                try {
                  const { data: dbNotice } = await announcementService.createAnnouncement(liveNotice);
                  if (dbNotice?.id) {
                    liveNotice.id = dbNotice.id;
                    liveNotice.fromSupabase = true;
                  }
                } catch {}
              }
              setNoticesList(prev => [liveNotice, ...prev]);
            }

            setShowAddLiveModal(false);
            showToast(adminT.savedSuccess);
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'कक्षा (Class)' : 'Target Class'}</label>
                <select name="classId" style={inputStyle} defaultValue="12th">
                  {CLASSES_CONFIG.map(c => (
                    <option key={c.id} value={c.id}>{getClassDisplayName(c, language)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'विषय (Subject)' : 'Subject'}</label>
                <input name="subject" required placeholder="e.g. History (इतिहास)" style={inputStyle} defaultValue="History" />
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'क्लास का शीर्षक / टॉपिक' : 'Lecture Title / Topic'}</label>
                <input name="title" required placeholder="e.g. Chapter 3 VVI MCQs Live Marathon" style={inputStyle} />
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'स्ट्रीम लिंक (YouTube / OBS)' : 'Stream URL (YouTube Unlisted or Video)'}</label>
                <input 
                  name="streamUrl" 
                  defaultValue="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                  placeholder="https://youtube.com/live/... or https://youtu.be/..." 
                  style={inputStyle} 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'शिक्षक का नाम' : 'Teacher Name'}</label>
                  <input name="instructor" defaultValue="Prof. Anand Kumar" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'समय / तारीख' : 'Scheduled Time'}</label>
                  <input name="time" defaultValue="Today 06:00 PM" style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'प्रारूप (Format)' : 'Format Track'}</label>
                <select name="formatType" style={inputStyle}>
                  <option value="objective">Objective (वस्तुनिष्ठ 50 Marks)</option>
                  <option value="subjective">Subjective (विषयनिष्ठ 50 Marks)</option>
                  <option value="all">General Class (सम्पूर्ण)</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '4px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" id="autoRecord" name="autoRecord" defaultChecked style={{ width: 16, height: 16, accentColor: '#10B981' }} />
                  <label htmlFor="autoRecord" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    {language === 'hi' ? 'क्लास समाप्त होने पर लाइब्रेरी में ऑटो-रिकॉर्ड करें' : 'Auto-record to Library when finished'}
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" id="goLiveNow" name="goLiveNow" style={{ width: 18, height: 18, accentColor: '#EF4444' }} />
                  <label htmlFor="goLiveNow" style={{ fontSize: 12, fontWeight: 700, color: '#EF4444', cursor: 'pointer' }}>
                    {language === 'hi' ? 'तुरंत लाइव प्रसारण शुरू करें (Broadcast Immediately)' : 'Broadcast Live Immediately'}
                  </label>
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: 13, marginTop: 4 }}>
                <span>{language === 'hi' ? 'क्लास प्रकाशित / लाइव करें' : 'Publish / Broadcast'}</span>
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: UPLOAD NOTE / PDF */}
      {/* ========================================================= */}
      {showAddNoteModal && (
        <ModalWrapper 
          onClose={() => {
            setShowAddNoteModal(false);
            setSelectedNoteFile(null);
            setNoteDriveUrl('');
            setNoteTitleInput('');
          }} 
          title={language === 'hi' ? '📚 नया नोट्स व PDF अपलोड करें' : 'Upload Study Material PDF'}
        >
          <form onSubmit={async (e) => {
            e.preventDefault();
            setIsUploadingPdf(true);
            try {
              const currentSubConfig = (SUBJECTS_BY_CLASS[noteModalClass] || []).find(s => s.id === noteModalSubject);
              const resolvedSubjectName = noteModalSubject === 'other' 
                ? (customSubjectText.trim() || 'General Arts') 
                : (currentSubConfig ? getSubjectDisplayName(currentSubConfig, language) : (noteModalSubject || 'History'));

              let generatedFileUrl = null;
              let uploadedToCloud = false;

              if (noteUploadType === 'file' && selectedNoteFile) {
                if (isSupabaseConfigured) {
                  const { url, error: uploadErr } = await studyMaterialService.uploadPdfFile(selectedNoteFile);
                  if (url && !uploadErr) {
                    generatedFileUrl = url;
                    uploadedToCloud = true;
                  } else {
                    console.warn('Supabase Storage upload fallback:', uploadErr);
                    generatedFileUrl = URL.createObjectURL(selectedNoteFile);
                  }
                } else {
                  generatedFileUrl = URL.createObjectURL(selectedNoteFile);
                }
              } else if (noteUploadType === 'link' && noteDriveUrl.trim()) {
                generatedFileUrl = noteDriveUrl.trim();
              }

              const badgeConfig = {
                objective: { badge: '🎯 50/50 OMR वस्तुनिष्ठ', color: '#059669', formatType: 'objective' },
                subjective: { badge: '📝 VVI विषयनिष्ठ नोट्स', color: '#2563EB', formatType: 'subjective' },
                all: { badge: '📑 सम्पूर्ण चैप्टर नोट्स', color: '#0D9488', formatType: 'all' },
                quick: { badge: '⚡ रैपिड रिवीज़न फॉर्मूला', color: '#D97706', formatType: 'all' }
              }[noteCategoryBadge] || { badge: 'VVI नोट्स', color: '#0D9488', formatType: 'all' };

              const finalTitle = noteTitleInput.trim() || 
                (selectedNoteFile ? selectedNoteFile.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ') : `${resolvedSubjectName} हस्तलिखित नोट्स`);

              const newNote = {
                id: 'mat-' + Date.now(),
                classId: noteModalClass,
                subjectId: noteModalSubject,
                subjectName: resolvedSubjectName,
                title: finalTitle,
                pages: `${notePagesInput || '28'} Pages`,
                fileSize: `${noteFileSizeInput || '6.5'} MB`,
                author: e.target.author?.value || 'Prof. Anand Kumar',
                formatType: badgeConfig.formatType,
                badge: badgeConfig.badge,
                badgeColor: badgeConfig.color,
                fileUrl: generatedFileUrl,
                fileName: selectedNoteFile ? selectedNoteFile.name : null,
                driveUrl: noteDriveUrl.trim() || null,
                dateAdded: 'Just Now'
              };

              if (isSupabaseConfigured) {
                const { data: dbNote, error: dbErr } = await studyMaterialService.createMaterial(newNote);
                if (dbNote?.id && !dbErr) {
                  newNote.id = dbNote.id;
                  newNote.fromSupabase = true;
                  uploadedToCloud = true;
                }
              }

              setNotesList(prev => [newNote, ...prev]);
              setShowAddNoteModal(false);
              setSelectedNoteFile(null);
              setNoteDriveUrl('');
              setNoteTitleInput('');
              showToast(
                uploadedToCloud
                  ? (language === 'hi' ? '☁️ PDF क्लाउड पर सेव हो गई — सभी छात्रों को दिखेगी!' : '☁️ Published to Supabase Cloud for all students!')
                  : (language === 'hi' ? '✅ नोट्स लाइब्रेरी में प्रकाशित हो गया!' : 'Note published to Library!')
              );
            } finally {
              setIsUploadingPdf(false);
            }
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              
              {/* UPLOAD METHOD TABS */}
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'अपलोड माध्यम चुनें' : 'Upload Method'}</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => setNoteUploadType('file')}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: noteUploadType === 'file' ? '2px solid var(--color-accent-teal)' : '1px solid var(--border-subtle)',
                      background: noteUploadType === 'file' ? 'var(--color-accent-teal-tint)' : 'var(--bg-surface-subtle)',
                      color: noteUploadType === 'file' ? 'var(--color-accent-teal)' : 'var(--text-secondary)',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6
                    }}
                  >
                    <UploadCloud size={14} />
                    <span>{language === 'hi' ? 'डिवाइस से PDF' : 'Upload File'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNoteUploadType('link')}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: noteUploadType === 'link' ? '2px solid var(--color-accent-teal)' : '1px solid var(--border-subtle)',
                      background: noteUploadType === 'link' ? 'var(--color-accent-teal-tint)' : 'var(--bg-surface-subtle)',
                      color: noteUploadType === 'link' ? 'var(--color-accent-teal)' : 'var(--text-secondary)',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6
                    }}
                  >
                    <Link2 size={14} />
                    <span>{language === 'hi' ? 'Google Drive लिंक' : 'Drive / Web Link'}</span>
                  </button>
                </div>
              </div>

              {/* OPTION 1: DEVICE FILE PICKER */}
              {noteUploadType === 'file' && (
                <div>
                  <input
                    id="teacherPdfPicker"
                    type="file"
                    accept=".pdf,application/pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
                          alert(language === 'hi' ? 'कृपया केवल PDF फाइल चुनें (.pdf)' : 'Please select a valid PDF file (.pdf)');
                          return;
                        }
                        setSelectedNoteFile(file);
                        const mb = (file.size / (1024 * 1024)).toFixed(1);
                        setNoteFileSizeInput(mb);
                        if (!noteTitleInput) {
                          const autoName = file.name
                            .replace(/\.pdf$/i, '')
                            .replace(/[-_]/g, ' ')
                            .replace(/\s+/g, ' ')
                            .trim();
                          setNoteTitleInput(autoName);
                        }
                      }
                    }}
                  />

                  {selectedNoteFile ? (
                    <div style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      border: '1.5px solid var(--color-accent-teal)',
                      background: 'rgba(13, 148, 136, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <FileCheck size={24} color="var(--color-accent-teal)" style={{ flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {selectedNoteFile.name}
                          </p>
                          <span style={{ fontSize: 10, color: 'var(--color-accent-teal)', fontWeight: 600 }}>
                            {noteFileSizeInput} MB • {language === 'hi' ? 'अपलोड के लिए तैयार ✓' : 'Ready to publish ✓'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => document.getElementById('teacherPdfPicker').click()}
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 6,
                          padding: '4px 8px',
                          fontSize: 10,
                          fontWeight: 700,
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {language === 'hi' ? 'बदलें' : 'Change'}
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => document.getElementById('teacherPdfPicker').click()}
                      style={{
                        border: '2px dashed var(--color-accent-teal)',
                        borderRadius: 10,
                        padding: '16px',
                        textAlign: 'center',
                        background: 'rgba(13, 148, 136, 0.03)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <UploadCloud size={28} color="var(--color-accent-teal)" style={{ margin: '0 auto 6px' }} />
                      <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                        {language === 'hi' ? '📄 यहाँ क्लिक करके PDF फाइल चुनें' : 'Click to select PDF from device'}
                      </p>
                      <span style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 2, display: 'block' }}>
                        {language === 'hi' ? 'फोन या कंप्यूटर से .pdf फाइल (अधिकतम 50MB)' : '.pdf format, max 50MB'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* OPTION 2: GOOGLE DRIVE LINK */}
              {noteUploadType === 'link' && (
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'Google Drive / वेब PDF लिंक' : 'Google Drive / Web PDF Link'}</label>
                  <input
                    type="url"
                    value={noteDriveUrl}
                    onChange={(e) => setNoteDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view"
                    style={inputStyle}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-tertiary)', marginTop: 3, display: 'block' }}>
                    {language === 'hi' 
                      ? '💡 ड्राइव लिंक "Anyone with link can view" पर सेट होना चाहिए ताकि सभी छात्र बिना रुकावट डाउनलोड कर सकें।' 
                      : 'Ensure Drive link sharing is set to "Anyone with the link can view".'}
                  </span>
                </div>
              )}

              {/* TARGET CLASS */}
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'लक्षित कक्षा (Target Class)' : 'Target Class'}</label>
                <select 
                  value={noteModalClass} 
                  onChange={(e) => {
                    setNoteModalClass(e.target.value);
                    const subList = SUBJECTS_BY_CLASS[e.target.value] || [];
                    if (subList.length > 0) setNoteModalSubject(subList[0].id);
                  }}
                  style={inputStyle}
                >
                  {CLASSES_CONFIG.map(c => (
                    <option key={c.id} value={c.id}>{getClassDisplayName(c, language)}</option>
                  ))}
                </select>
              </div>

              {/* SUBJECT SELECTOR */}
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'विषय (Subject)' : 'Subject'}</label>
                <select 
                  value={noteModalSubject} 
                  onChange={(e) => setNoteModalSubject(e.target.value)} 
                  style={inputStyle}
                >
                  {(SUBJECTS_BY_CLASS[noteModalClass] || []).map(sub => (
                    <option key={sub.id} value={sub.id}>
                      {getSubjectDisplayName(sub, language)} ({sub.name})
                    </option>
                  ))}
                  <option value="other">{language === 'hi' ? '➕ अन्य विषय (Other Subject)' : '➕ Other Subject'}</option>
                </select>
                {noteModalSubject === 'other' && (
                  <input
                    value={customSubjectText}
                    onChange={(e) => setCustomSubjectText(e.target.value)}
                    placeholder={language === 'hi' ? 'विषय का नाम दर्ज करें' : 'Enter custom subject name'}
                    style={{ ...inputStyle, marginTop: 6 }}
                    required
                  />
                )}
              </div>

              {/* NOTES TITLE */}
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'नोट्स का शीर्षक (Title)' : 'Notes Title'}</label>
                <input 
                  value={noteTitleInput} 
                  onChange={(e) => setNoteTitleInput(e.target.value)}
                  required 
                  placeholder={language === 'hi' ? 'e.g. 12th इतिहास: हड़प्पा सभ्यता हस्तलिखित VVI नोट्स' : 'e.g. Harappan Civilization VVI Handwritten Notes'} 
                  style={inputStyle} 
                />
              </div>

              {/* CATEGORY / EXAM TRACK */}
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'श्रेणी / परीक्षा ट्रैक (Category Track)' : 'Category Track'}</label>
                <select 
                  value={noteCategoryBadge} 
                  onChange={(e) => setNoteCategoryBadge(e.target.value)} 
                  style={inputStyle}
                >
                  <option value="objective">🎯 50/50 OMR वस्तुनिष्ठ नोट्स (Objective Track)</option>
                  <option value="subjective">📝 VVI विषयनिष्ठ मॉडल उत्तर (Subjective Track)</option>
                  <option value="all">📑 सम्पूर्ण चैप्टर नोट्स (Full Chapter Notes)</option>
                  <option value="quick">⚡ रैपिड रिवीज़न फॉर्मूला शीट (Formula & Mindmap)</option>
                </select>
              </div>

              {/* PAGES & SIZE */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'कुल पृष्ठ (Pages)' : 'Total Pages'}</label>
                  <input 
                    value={notePagesInput} 
                    onChange={(e) => setNotePagesInput(e.target.value)} 
                    style={inputStyle} 
                  />
                </div>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'साइज (MB)' : 'File Size (MB)'}</label>
                  <input 
                    value={noteFileSizeInput} 
                    onChange={(e) => setNoteFileSizeInput(e.target.value)} 
                    style={inputStyle} 
                  />
                </div>
              </div>

              {/* FACULTY / AUTHOR */}
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'लेखक / शिक्षक (Faculty Author)' : 'Faculty / Author'}</label>
                <input name="author" defaultValue="Prof. Anand Kumar" style={inputStyle} />
              </div>

              <button type="submit" disabled={isUploadingPdf} className="btn-primary" style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: 13, marginTop: 4, opacity: isUploadingPdf ? 0.7 : 1 }}>
                <span>{isUploadingPdf ? (language === 'hi' ? '⏳ अपलोड हो रहा है...' : '⏳ Uploading...') : (language === 'hi' ? '🚀 लाइब्रेरी में नोट्स प्रकाशित करें' : 'Publish to Student Library')}</span>
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: POST NOTICE */}
      {/* ========================================================= */}
      {showAddNoticeModal && (
        <ModalWrapper onClose={() => setShowAddNoticeModal(false)} title={language === 'hi' ? 'नई सूचना जारी करें' : 'Broadcast Announcement'}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const newNotice = {
              id: 'not-' + Date.now(),
              classId: fd.get('classId') || 'all',
              title: fd.get('title'),
              content: fd.get('content'),
              priority: fd.get('priority') || 'normal',
              date: 'Just Now',
              badge: fd.get('priority') === 'urgent' ? 'महत्वपूर्ण' : 'सूचना'
            };
            if (isSupabaseConfigured) {
              try {
                const { data: dbNotice } = await announcementService.createAnnouncement(newNotice);
                if (dbNotice?.id) {
                  newNotice.id = dbNotice.id;
                  newNotice.fromSupabase = true;
                }
              } catch {}
            }
            setNoticesList(prev => [newNotice, ...prev]);
            setShowAddNoticeModal(false);
            showToast(adminT.savedSuccess);
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'लक्षित कक्षा' : 'Target Audience'}</label>
                <select name="classId" style={inputStyle} defaultValue="all">
                  <option value="all">{language === 'hi' ? 'सभी कक्षाएं (All Classes)' : 'All Classes'}</option>
                  {CLASSES_CONFIG.map(c => (
                    <option key={c.id} value={c.id}>{getClassDisplayName(c, language)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'सूचना का शीर्षक' : 'Notice Headline'}</label>
                <input name="title" required placeholder="e.g. बिहार बोर्ड 2026 परीक्षा फॉर्म सूचना" style={inputStyle} />
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'विस्तृत विवरण' : 'Detailed Message'}</label>
                <textarea name="content" required rows="3" placeholder="Enter notice content for students..." style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'प्राथमिकता (Priority)' : 'Priority'}</label>
                <select name="priority" style={inputStyle}>
                  <option value="normal">Normal Notice</option>
                  <option value="urgent">Urgent / Exam Alert (Red Highlight)</option>
                </select>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: 13, marginTop: 4 }}>
                <span>{language === 'hi' ? 'सूचना जारी करें' : 'Post Announcement'}</span>
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: ENROLL NEW STUDENT */}
      {/* ========================================================= */}
      {showAddStudentModal && (
        <ModalWrapper onClose={() => setShowAddStudentModal(false)} title={language === 'hi' ? 'नया छात्र नामांकित करें' : 'Enroll New Student'}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const newStudent = {
              id: 'std-' + Date.now(),
              name: fd.get('name'),
              rollNo: fd.get('rollNo') || `IAC-2026-${Math.floor(100 + Math.random() * 900)}`,
              phone: fd.get('phone') || '9876543210',
              classId: fd.get('classId') || '12th',
              attendance: '100%',
              score: '0.0%',
              fees: fd.get('fees') || 'paid'
            };
            setStudentsList(prev => [newStudent, ...prev]);
            setShowAddStudentModal(false);
            showToast(adminT.savedSuccess);
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'विद्यार्थी का नाम' : 'Student Full Name'}</label>
                <input name="name" required placeholder="e.g. Ramesh Kumar" style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'मोबाइल नंबर' : 'Phone'}</label>
                  <input name="phone" required placeholder="10-digit number" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'कक्षा' : 'Class'}</label>
                  <select name="classId" style={inputStyle} defaultValue="12th">
                    {CLASSES_CONFIG.map(c => (
                      <option key={c.id} value={c.id}>{getClassDisplayName(c, language)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'नामांकन शुल्क स्थिति' : 'Fee Payment Status'}</label>
                <select name="fees" style={inputStyle}>
                  <option value="paid">Paid (पूर्ण भुगतान)</option>
                  <option value="pending">Pending (बकाया)</option>
                </select>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: 13, marginTop: 4 }}>
                <span>{language === 'hi' ? 'छात्र नामांकित करें' : 'Enroll Student'}</span>
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: ADD TOPPER */}
      {/* ========================================================= */}
      {showAddTopperModal && (
        <ModalWrapper onClose={() => setShowAddTopperModal(false)} title={language === 'hi' ? 'नया टॉपर छात्र जोड़ें' : 'Add Board Topper'}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const newTopper = {
              id: 'top-' + Date.now(),
              name: fd.get('name'),
              score: fd.get('score') || '450/500',
              rank: fd.get('rank') || 'District Rank 1',
              classId: '12th',
              year: '2024-25',
              badge: '🥇 ' + (fd.get('percent') || '90%')
            };
            setToppersList(prev => [newTopper, ...prev]);
            setShowAddTopperModal(false);
            showToast(adminT.savedSuccess);
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={labelStyle}>{language === 'hi' ? 'छात्र का नाम' : 'Topper Name'}</label>
                <input name="name" required placeholder="e.g. Pooja Kumari" style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'प्राप्तांक (Score)' : 'Score'}</label>
                  <input name="score" required placeholder="e.g. 458/500" style={inputStyle} defaultValue="458/500" />
                </div>
                <div>
                  <label style={labelStyle}>{language === 'hi' ? 'प्रतिशत' : 'Percentage'}</label>
                  <input name="percent" placeholder="e.g. 91.6%" style={inputStyle} defaultValue="91.6%" />
                </div>
              </div>

              <div>
                <label style={labelStyle}>{language === 'hi' ? 'रैंक / सम्मान' : 'Rank / Title'}</label>
                <input name="rank" required placeholder="e.g. जिला प्रथम (Rank 1)" style={inputStyle} defaultValue="District Rank 1" />
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', borderRadius: 10, fontSize: 13, marginTop: 4 }}>
                <span>{language === 'hi' ? 'टॉपर सूची में जोड़ें' : 'Save Topper'}</span>
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Floating Toast Message */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--color-primary-navy)',
          color: '#FFFFFF',
          padding: '10px 18px',
          borderRadius: 12,
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          fontWeight: 700,
          zIndex: 150
        }}>
          <CheckCircle size={16} color="#2DD4BF" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}

// Modal helper wrapper component
function ModalWrapper({ children, title, onClose }) {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 120,
      padding: 16
    }}>
      <div style={{
        background: 'var(--bg-surface)',
        borderRadius: 18,
        width: '100%',
        maxWidth: 440,
        boxShadow: 'var(--shadow-xl)',
        border: '1px solid var(--border-subtle)',
        overflow: 'hidden'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 18px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface-subtle)'
        }}>
          <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: 16 }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: '16px 18px' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

const labelStyle = {
  fontSize: 11,
  fontWeight: 700,
  color: 'var(--text-primary)',
  marginBottom: 4,
  display: 'block'
};

const inputStyle = {
  width: '100%',
  padding: '8px 12px',
  borderRadius: 8,
  border: '1px solid var(--border-subtle)',
  background: 'var(--bg-surface-subtle)',
  color: 'var(--text-primary)',
  fontSize: 12,
  outline: 'none',
  boxSizing: 'border-box'
};
