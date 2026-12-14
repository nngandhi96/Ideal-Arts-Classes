import React, { useState, useEffect } from 'react';
import { 
  Search, BookOpen, Video, FileText, Download, 
  Bookmark, Check, Play, Filter, Clock, Eye, Sparkles,
  Target, PenTool, CheckCircle2, ChevronRight, Layers
} from 'lucide-react';
import { 
  CLASSES_CONFIG, 
  SUBJECTS_BY_CLASS, 
  STUDY_MATERIALS,
  getSubjectDisplayName,
  getClassDisplayName,
  getClassStreamDisplayName
} from '../data/curriculumData';
import { translations } from '../data/translations';
import { isSupabaseConfigured, studyMaterialService } from '../lib/supabaseClient';

export function LibrarySection({ 
  selectedClass = '12th', 
  onSelectClass, 
  selectedMode = 'all', 
  onSelectMode, 
  onOpenPdfPreview,
  onOpenVideo,
  language = 'en'
}) {
  const t = translations[language] || translations.en;

  const [activeSubject, setActiveSubject] = useState('All');
  const [formatFilter, setFormatFilter] = useState('all'); // 'all' | 'pdf' | 'video'
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set(['mat-12-hist-obj', 'mat-12-pol-subj']));
  const [downloadedIds, setDownloadedIds] = useState(new Set(['mat-12-hin-obj']));

  const [allMaterials, setAllMaterials] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_notes');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [
      {
        id: 'rec-sample-12',
        classId: '12th',
        subjectId: 'history',
        subjectName: 'History (इतिहास)',
        title: language === 'hi' 
          ? 'हड़प्पा सभ्यता: सम्पूर्ण डिजिटल बोर्ड व्याख्यान (Live Class Recording)' 
          : 'Harappan Civilization: Complete Smart Board Lecture (Live Recording)',
        author: 'Prof. Anand Kumar',
        pages: 'Live Recording (58 Mins)',
        fileSize: '1080p HD',
        formatType: 'all',
        badge: language === 'hi' ? '📹 डिजिटल बोर्ड रिकॉर्डिंग' : '📹 Smart Board Recording',
        badgeColor: '#EF4444',
        isRecordedVideo: true,
        streamUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
      },
      ...STUDY_MATERIALS
    ];
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        const saved = localStorage.getItem('ideal_admin_notes');
        if (saved) setAllMaterials(JSON.parse(saved));
      } catch (e) {}
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let isMounted = true;
    async function fetchSupabaseNotes() {
      try {
        const { data, error } = await studyMaterialService.getMaterials('all');
        if (!isMounted || error || !data || data.length === 0) return;

        const mapped = data.map(n => ({
          id: n.id,
          classId: n.class_id,
          subjectId: n.subject_id,
          subjectName: n.subject_name || n.chapter_name || n.subject_id,
          title: language === 'hi' ? (n.title_hindi || n.title) : n.title,
          author: n.author || 'Prof. Anand Kumar',
          pages: `${n.pages_count || 24} Pages`,
          fileSize: n.file_size || 'PDF',
          formatType: n.format_type || (n.mode === 'both' ? 'all' : n.mode) || 'all',
          badge: n.badge_label || 'VVI नोट्स',
          badgeColor: n.badge_color || '#0D9488',
          fileUrl: n.file_url || null,
          isRecordedVideo: Boolean(n.is_recorded_video),
          streamUrl: n.is_recorded_video ? n.file_url : undefined,
          fromSupabase: true
        }));

        setAllMaterials(prev => {
          const dbIds = new Set(mapped.map(m => m.id));
          const remaining = prev.filter(item => !dbIds.has(item.id) && !item.fromSupabase);
          return [...mapped, ...remaining];
        });
      } catch (err) {
        console.warn('Supabase library sync error:', err);
      }
    }
    fetchSupabaseNotes();
    return () => { isMounted = false; };
  }, [language]);

  const currentClassInfo = CLASSES_CONFIG.find(c => c.id === selectedClass) || CLASSES_CONFIG[0];
  const classSubjects = SUBJECTS_BY_CLASS[selectedClass] || [];

  const toggleBookmark = (id, e) => {
    e.stopPropagation();
    setBookmarkedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDownload = (id, e) => {
    e.stopPropagation();
    setDownloadedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredMaterials = allMaterials.filter(item => {
    const matchesClass = item.classId === selectedClass;
    const matchesSubject = activeSubject === 'All' || item.subjectId === activeSubject;
    
    let matchesMode = true;
    if (currentClassInfo.hasObjectiveSubjectiveSplit && selectedMode !== 'all') {
      matchesMode = item.formatType === selectedMode || item.formatType === 'all';
    }

    let matchesFormat = true;
    if (formatFilter === 'pdf') {
      matchesFormat = !item.isRecordedVideo;
    } else if (formatFilter === 'video') {
      matchesFormat = !!item.isRecordedVideo;
    }

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || 
      item.title.toLowerCase().includes(query) || 
      item.subjectName.toLowerCase().includes(query) || 
      item.author.toLowerCase().includes(query);

    return matchesClass && matchesSubject && matchesMode && matchesFormat && matchesSearch;
  });

  return (
    <div style={{ padding: '16px 16px 80px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      
      {/* 1. Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
          <span style={{ fontSize: 11, color: 'var(--color-accent-teal)', fontWeight: 700 }}>
            {t.common.taglineMotto}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
            {filteredMaterials.length} {t.library.notesFound}
          </span>
        </div>
        <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', margin: 0 }}>
          {t.library.headerTitle}
        </h2>
        <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '3px 0 0' }}>
          {getClassDisplayName(currentClassInfo, language)} ({getClassStreamDisplayName(currentClassInfo, language)})
        </p>
      </div>

      {/* 2. Class Selector Strip */}
      <div style={{
        display: 'flex',
        gap: 6,
        overflowX: 'auto',
        paddingBottom: 2,
        scrollbarWidth: 'none'
      }}>
        {CLASSES_CONFIG.map(cls => (
          <button
            key={cls.id}
            onClick={() => {
              if (onSelectClass) onSelectClass(cls.id);
              setActiveSubject('All');
            }}
            style={{
              padding: '6px 12px',
              borderRadius: 10,
              border: selectedClass === cls.id 
                ? '1.5px solid var(--color-accent-teal)' 
                : '1px solid var(--border-subtle)',
              background: selectedClass === cls.id 
                ? 'var(--color-accent-teal)' 
                : 'var(--bg-surface)',
              color: selectedClass === cls.id ? '#FFFFFF' : 'var(--text-secondary)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease'
            }}
          >
            {getClassDisplayName(cls, language)}
          </button>
        ))}
      </div>

      {/* 3. DEDICATED OBJECTIVE / SUBJECTIVE TABS (For 11th & 12th) */}
      {currentClassInfo.hasObjectiveSubjectiveSplit && (
        <div style={{
          display: 'flex',
          background: 'var(--bg-surface-subtle)',
          borderRadius: 12,
          padding: 3,
          border: '1px solid var(--border-subtle)'
        }}>
          {[
            { id: 'all', label: t.dashboard.modeAll, icon: Layers },
            { id: 'objective', label: `🎯 ${t.dashboard.modeObj}`, icon: Target },
            { id: 'subjective', label: `📝 ${t.dashboard.modeSubj}`, icon: PenTool }
          ].map(tab => {
            const isSelected = selectedMode === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectMode && onSelectMode(tab.id)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  padding: '7px 4px',
                  borderRadius: 9,
                  border: 'none',
                  background: isSelected ? 'var(--bg-surface)' : 'transparent',
                  color: isSelected 
                    ? tab.id === 'objective' ? '#059669' : tab.id === 'subjective' ? '#2563EB' : 'var(--color-accent-teal)' 
                    : 'var(--text-secondary)',
                  fontWeight: isSelected ? 800 : 600,
                  fontSize: 10,
                  cursor: 'pointer',
                  boxShadow: isSelected ? 'var(--shadow-xs)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={12} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 4. Search Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        background: 'var(--bg-surface)',
        border: '1.5px solid var(--border-subtle)',
        borderRadius: 12,
        padding: '8px 12px',
        boxShadow: 'var(--shadow-xs)'
      }}>
        <Search size={16} color="var(--text-tertiary)" />
        <input 
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.library.searchPlaceholder}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontSize: 12,
            color: 'var(--text-primary)'
          }}
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            style={{ border: 'none', background: 'transparent', fontSize: 11, color: 'var(--text-tertiary)', cursor: 'pointer' }}
          >
            {language === 'hi' ? 'साफ़ करें' : 'Clear'}
          </button>
        )}
      </div>

      {/* 5. Subject Filter Chips (Clean single-language subject title, no stacked hindiName) */}
      <div style={{
        display: 'flex',
        gap: 6,
        overflowX: 'auto',
        paddingBottom: 4,
        scrollbarWidth: 'none'
      }}>
        <button
          onClick={() => setActiveSubject('All')}
          style={{
            whiteSpace: 'nowrap',
            padding: '5px 12px',
            borderRadius: 9999,
            border: activeSubject === 'All' ? '1.5px solid var(--color-accent-teal)' : '1px solid var(--border-subtle)',
            background: activeSubject === 'All' ? 'var(--color-accent-teal-tint)' : 'var(--bg-surface)',
            color: activeSubject === 'All' ? 'var(--color-accent-teal)' : 'var(--text-secondary)',
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          {t.library.allSubjectsChip} ({classSubjects.length})
        </button>

        {classSubjects.map(sub => (
          <button
            key={sub.id}
            onClick={() => setActiveSubject(sub.id)}
            style={{
              whiteSpace: 'nowrap',
              padding: '5px 12px',
              borderRadius: 9999,
              border: activeSubject === sub.id ? `1.5px solid ${sub.color}` : '1px solid var(--border-subtle)',
              background: activeSubject === sub.id ? sub.bgLight : 'var(--bg-surface)',
              color: activeSubject === sub.id ? sub.color : 'var(--text-secondary)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {getSubjectDisplayName(sub, language)}
          </button>
        ))}
      </div>

      {/* Format Filter Bar (All / Notes & PDFs / Recorded Videos) */}
      <div style={{
        display: 'flex',
        background: 'var(--bg-surface-subtle)',
        padding: 3,
        borderRadius: 12,
        border: '1px solid var(--border-subtle)'
      }}>
        {[
          { id: 'all', label: language === 'hi' ? '📑 सम्पूर्ण' : 'All' },
          { id: 'pdf', label: language === 'hi' ? '📚 नोट्स / PDF' : 'Notes & PDF' },
          { id: 'video', label: language === 'hi' ? '📹 रिकॉर्डेड क्लास' : 'Video Lectures' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setFormatFilter(tab.id)}
            style={{
              flex: 1,
              padding: '7px',
              border: 'none',
              borderRadius: 8,
              background: formatFilter === tab.id ? 'var(--bg-surface)' : 'transparent',
              color: formatFilter === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: formatFilter === tab.id ? 800 : 600,
              fontSize: 11,
              boxShadow: formatFilter === tab.id ? 'var(--shadow-xs)' : 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              transition: 'all 0.15s ease'
            }}
          >
            {tab.id === 'video' && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#EF4444' }} />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* 6. Materials List Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filteredMaterials.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '36px 16px',
            background: 'var(--bg-surface)',
            borderRadius: 14,
            border: '1px dashed var(--border-subtle)'
          }}>
            <BookOpen size={36} color="var(--text-tertiary)" style={{ margin: '0 auto 8px' }} />
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              {t.library.noNotesMsg}
            </p>
          </div>
        ) : (
          filteredMaterials.map(item => {
            const isBookmarked = bookmarkedIds.has(item.id);
            const isDownloaded = downloadedIds.has(item.id);
            const isVideo = item.isRecordedVideo;

            return (
              <div
                key={item.id}
                onClick={() => isVideo ? onOpenVideo && onOpenVideo(item) : onOpenPdfPreview(item)}
                className="art-card"
                style={{
                  padding: '14px',
                  borderRadius: 14,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  borderLeft: `4px solid ${item.badgeColor || (isVideo ? '#EF4444' : '#0D9488')}`
                }}
              >
                {/* Top Badge & Actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 800,
                      color: item.badgeColor || (isVideo ? '#EF4444' : 'var(--color-accent-teal)'),
                      background: 'var(--bg-surface-subtle)',
                      padding: '2px 8px',
                      borderRadius: 6,
                      border: `1px solid ${item.badgeColor || (isVideo ? '#EF4444' : 'var(--color-accent-teal)')}`
                    }}>
                      {item.badge}
                    </span>

                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {getSubjectDisplayName(item.subjectName, language)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      onClick={(e) => toggleBookmark(item.id, e)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: isBookmarked ? 'var(--color-accent-teal)' : 'var(--text-tertiary)'
                      }}
                      title="Bookmark"
                    >
                      <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
                    </button>

                    <button
                      onClick={(e) => toggleDownload(item.id, e)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: isDownloaded ? '#10B981' : 'var(--text-tertiary)'
                      }}
                      title="Offline Download"
                    >
                      <Download size={16} />
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <h4 style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    lineHeight: 1.4,
                    marginBottom: 4
                  }}>
                    {item.title}
                  </h4>
                  <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {language === 'hi' ? 'शिक्षक / लेखक:' : 'Faculty / Author:'} <strong style={{ color: 'var(--text-primary)' }}>{item.author}</strong>
                  </p>
                </div>

                {/* Footer Info */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 11,
                  color: 'var(--text-tertiary)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      {isVideo ? <Video size={13} color="#EF4444" /> : <FileText size={12} />}
                      {item.pages}
                    </span>
                    <span>• {item.fileSize}</span>
                  </div>

                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 4, 
                    color: isVideo ? '#EF4444' : 'var(--color-accent-teal)', 
                    fontWeight: 700 
                  }}>
                    {isVideo && <Play size={12} fill="#EF4444" />}
                    <span>{isVideo ? (language === 'hi' ? 'वीडियो देखें' : 'Watch Video') : t.library.readPdfBtn}</span>
                    <ChevronRight size={13} />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
