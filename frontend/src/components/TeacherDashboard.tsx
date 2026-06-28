/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  User, 
  AttendanceStatus
} from '../types';
import { teacherApi } from '../api/teacher';
import { 
  PlusCircle, 
  Clock, 
  History, 
  Download, 
  ChevronDown, 
  ChevronUp,
  Trash2,
  AlertCircle
} from 'lucide-react';

interface TeacherDashboardProps {
  currentTeacherUser: User;
}

export default function TeacherDashboard({
  currentTeacherUser,
}: TeacherDashboardProps) {
  // Current semester is 6, past is 5
  const [selectedSemesterView, setSelectedSemesterView] = useState<number>(6);

  // Data states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [assignments, setAssignments] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [sessionAttendance, setSessionAttendance] = useState<{ [sessionId: string]: any[] }>({});

  // UI states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'classes' | 'history' | 'audit' | 'previous'>('classes');
  
  // State for toggling row expansion to reduce congestion in tables
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  
  // Create Session Form State
  const [sessionForm, setSessionForm] = useState({
    assignmentId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '10:30',
    endTime: '11:30',
    hours: 1,
    topic: ''
  });

  // Selected session to edit attendance
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [draftAttendance, setDraftAttendance] = useState<{ [studentId: string]: { status: AttendanceStatus; remarks: string } }>({});
  const [auditReason, setAuditReason] = useState('');
  const [showAuditFields, setShowAuditFields] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch data on mount
  useEffect(() => {
    const fetchTeacherData = async () => {
      try {
        setLoading(true);
        const [assignmentsRes, sessionsRes, auditsRes] = await Promise.all([
          teacherApi.getMyTeachingAssignments(),
          teacherApi.getMyClassSessions(),
          teacherApi.getAttendanceAudits()
        ]);
        
        setAssignments(assignmentsRes.teachingAssignments || []);
        setSessions(sessionsRes.classSessions || []);
        setAudits(auditsRes.audits || []);
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Failed to load teacher data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchTeacherData();
  }, []);

  // Set default form assignment when assignments load
  useEffect(() => {
    if (assignments.length > 0 && !sessionForm.assignmentId) {
      setSessionForm(prev => ({ ...prev, assignmentId: assignments[0].id }));
    }
  }, [assignments, sessionForm.assignmentId]);

  // Derived subjects and sections taught
  const assignedClassesList = useMemo(() => {
    return assignments.map(ta => {
      const subject = ta.offering?.deptSubject?.subject;
      const semester = ta.offering?.deptSubject?.semester;
      const section = ta.section;
      const students = section?.students || [];

      // Class Sessions created for this assignment
      const assignmentSessions = sessions.filter(s => s.assignmentId === ta.id);
      const classesConducted = assignmentSessions.length;

      return {
        id: ta.id,
        subject,
        section,
        semester,
        students,
        studentCount: students.length,
        classesConducted,
        sessionsCount: assignmentSessions.length
      };
    });
  }, [assignments, sessions]);

  // Fetch attendance for a session when expanding it, if not already fetched
  const loadAttendanceForSession = async (sessionId: string) => {
    if (sessionAttendance[sessionId]) return sessionAttendance[sessionId];
    try {
      const res = await teacherApi.getAttendanceForSession(sessionId);
      setSessionAttendance(prev => ({ ...prev, [sessionId]: res.records || [] }));
      return res.records || [];
    } catch (err: any) {
      console.error('Failed to load attendance for session', sessionId, err);
      return [];
    }
  };

  const handleExpandSession = async (sessionId: string) => {
    if (expandedSessionId === sessionId) {
      setExpandedSessionId(null);
    } else {
      setExpandedSessionId(sessionId);
      await loadAttendanceForSession(sessionId);
    }
  };

  // Open attendance marker
  const handleOpenMarker = async (session: any) => {
    setEditingSessionId(session.id);
    setAuditReason('');
    setShowAuditFields(false);

    // Fetch latest attendance
    const records = await loadAttendanceForSession(session.id);

    // Find all students for this session's assignment
    const ta = assignments.find(t => t.id === session.assignmentId);
    if (!ta) return;
    
    const students = ta.section?.students || [];
    
    const draft: typeof draftAttendance = {};
    students.forEach((st: any) => {
      const att = records.find((a: any) => a.studentId === st.id);
      draft[st.id] = {
        status: att?.status || 'ABSENT',
        remarks: att?.remarks || ''
      };
    });
    setDraftAttendance(draft);
  };

  // Bulk Apply attendance
  const handleBulkMark = (status: AttendanceStatus) => {
    const updatedDraft = { ...draftAttendance };
    Object.keys(updatedDraft).forEach(studentId => {
      updatedDraft[studentId] = {
        ...updatedDraft[studentId],
        status: status
      };
    });
    setDraftAttendance(updatedDraft);
    setShowAuditFields(true);
  };

  // Status handler for a single student in list
  const handleSingleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setDraftAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }));
    setShowAuditFields(true);
  };

  const handleSingleRemarkChange = (studentId: string, remarks: string) => {
    setDraftAttendance(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks }
    }));
  };

  // Save modified or marked attendance
  const handleSaveAttendance = async () => {
    if (!editingSessionId) return;
    
    const session = sessions.find(s => s.id === editingSessionId);
    if (!session) return;
    
    setIsSubmitting(true);
    
    try {
      // Check if we need to mark new records or update existing ones
      const existingRecords = sessionAttendance[editingSessionId] || [];
      
      // If no existing records, it's a first-time bulk mark
      if (existingRecords.length === 0) {
        const recordsToMark = Object.entries(draftAttendance).map(([studentId, data]: [string, any]) => ({
          studentId,
          status: data.status,
          remarks: data.remarks
        }));
        
        await teacherApi.markAttendance({
          sessionId: editingSessionId,
          records: recordsToMark
        });
      } else {
        // We have existing records, we need to update the changed ones
        const updatePromises = Object.entries(draftAttendance).map(async ([studentId, data]: [string, any]) => {
          const existing = existingRecords.find((r: any) => r.studentId === studentId);
          if (existing) {
            // Only update if status or remarks changed
            if (existing.status !== data.status || existing.remarks !== data.remarks) {
              await teacherApi.updateAttendance(existing.id, {
                status: data.status,
                remarks: data.remarks,
                reason: auditReason || 'Instructor manual update'
              });
            }
          }
        });
        
        await Promise.all(updatePromises);
      }
      
      // Refresh the session attendance and audits
      const [newAtt, newAudits] = await Promise.all([
        teacherApi.getAttendanceForSession(editingSessionId),
        teacherApi.getAttendanceAudits()
      ]);
      
      setSessionAttendance(prev => ({ ...prev, [editingSessionId]: newAtt.records }));
      setAudits(newAudits.audits);
      
      setEditingSessionId(null);
      setAuditReason('');
      setShowAuditFields(false);
      alert('Attendance saved successfully!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save attendance');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Creating session form submission
  const handleCreateSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.assignmentId) return;

    setIsSubmitting(true);
    try {
      const res = await teacherApi.createClassSession({
        assignmentId: sessionForm.assignmentId,
        date: sessionForm.date,
        startTime: sessionForm.startTime,
        endTime: sessionForm.endTime,
        hours: Number(sessionForm.hours),
        topic: sessionForm.topic
      });
      
      const newSession = res.classSession;
      
      // Add to local state
      setSessions(prev => [newSession, ...prev]);
      
      // Find students in the section
      const ta = assignments.find(t => t.id === sessionForm.assignmentId);
      const students = ta?.section?.students || [];
      
      // Default populate as ABSENT via markAttendance
      if (students.length > 0) {
        const recordsToMark = students.map((st: any) => ({
          studentId: st.id,
          status: 'ABSENT',
          remarks: ''
        }));
        
        await teacherApi.markAttendance({
          sessionId: newSession.id,
          records: recordsToMark as any
        });
      }
      
      setShowCreateModal(false);
      handleOpenMarker(newSession);

      // Reset Form
      setSessionForm({
        assignmentId: assignments[0]?.id || '',
        date: new Date().toISOString().split('T')[0],
        startTime: '10:30',
        endTime: '11:30',
        hours: 1,
        topic: ''
      });
      
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create session');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete session
  const handleDeleteSession = async (sessionId: string) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    try {
      await teacherApi.deleteClassSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Failed to delete session');
    }
  };

  // CSV Exporter for Teacher
  const handleExportCSV = async (assignmentId: string) => {
    const ta = assignments.find(t => t.id === assignmentId);
    if (!ta) return;

    const subject = ta.offering?.deptSubject?.subject;
    const section = ta.section;
    if (!subject || !section) return;

    // Get all sessions for this assignment
    const assignmentSessions = sessions.filter(s => s.assignmentId === assignmentId);
    const students = section.students || [];

    // Make sure we have attendance for all these sessions
    await Promise.all(assignmentSessions.map(s => loadAttendanceForSession(s.id)));

    // CSV format: Student Name, USN, Total Classes, Attended, Percentage, Status
    const headers = ['Student Name', 'USN', 'Total Hours Conducted', 'Total Hours Attended', 'Attendance Percentage', 'Status (Eligible/Shortage)'];
    const rows = students.map((st: any) => {
      let hoursAttended = 0;
      let hoursConducted = 0;

      for (const sess of assignmentSessions) {
        hoursConducted += 1; // Assuming 1 hour per session for simplicity if hours is missing
        
        const sessAtt = sessionAttendance[sess.id] || [];
        const att = sessAtt.find((a: any) => a.studentId === st.id);
        
        if (att && (att.status === 'PRESENT' || att.status === 'LATE' || att.status === 'EXCUSED')) {
          hoursAttended += 1;
        }
      }

      const pct = hoursConducted > 0 ? Math.round((hoursAttended / hoursConducted) * 10000) / 100 : 100;
      return [
        `"${st.user?.name || 'Unknown'}"`,
        st.usn,
        hoursConducted,
        hoursAttended,
        `${pct}%`,
        pct >= 75 ? 'ELIGIBLE' : 'SHORTAGE'
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Attendance_Report_${subject.code}_${section.name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-4 border-[#8AA682] border-t-transparent animate-spin" />
          <p className="text-natural-muted font-medium animate-pulse">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex flex-col items-center">
        <AlertCircle className="h-10 w-10 mb-4" />
        <h3 className="text-lg font-bold">Error Loading Dashboard</h3>
        <p className="mt-2">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-white rounded-lg shadow-sm font-semibold border border-red-200 hover:bg-red-50"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-natural-sand">
        <div>
          <span className="text-xs font-semibold text-[#8AA682] bg-[#8AA682]/15 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Faculty Dashboard
          </span>
          <h2 className="text-3xl font-serif font-medium text-natural-dark mt-2" id="teacher_welcome_name">
            Welcome, {currentTeacherUser.name}
          </h2>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 text-xs bg-[#8AA682] hover:bg-[#7a9572] font-semibold px-4 py-2.5 rounded-lg text-white shadow-sm transition active:scale-95 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Create Class Session & Prepopulate
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-natural-sand">
        <button
          onClick={() => { setActiveTab('classes'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'classes' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Assigned Classes ({assignedClassesList.length})
        </button>
        <button
          onClick={() => { setActiveTab('history'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'history' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Conducted History ({sessions.length})
        </button>
        <button
          onClick={() => { setActiveTab('audit'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'audit' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          My Audit Trail Logs ({audits.length})
        </button>
        <button
          onClick={() => { setActiveTab('previous'); setEditingSessionId(null); }}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'previous' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Previous Semester Logs
        </button>
      </div>

      {/* RENDER TAB CONTENTS */}

      {/* TAB 1: Assigned Classes */}
      {activeTab === 'classes' && !editingSessionId && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {assignedClassesList.map((cls: any) => {
            if (!cls) return null;
            return (
              <div key={cls.id} className="bg-white rounded-2xl shadow-sm border border-natural-sand p-6 flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700">{cls.subject?.code}</span>
                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded">Semester {cls.semester}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-800 mt-2.5 line-clamp-1">{cls.subject?.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">Section: <span className="font-bold text-slate-600">{cls.section?.name}</span></p>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-50 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Students</div>
                      <div className="text-xs font-bold text-slate-700">{cls.studentCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Sessions</div>
                      <div className="text-xs font-bold text-sky-700">{cls.sessionsCount}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleExportCSV(cls.id)}
                    className="flex-1 flex items-center justify-center gap-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-2 rounded-lg font-medium transition active:scale-95"
                  >
                    <Download className="h-3 w-3" />
                    CSV Report
                  </button>
                  <button
                    onClick={() => {
                      setSessionForm(prev => ({ ...prev, assignmentId: cls.id }));
                      setShowCreateModal(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-1 text-[11px] bg-[#8AA682] hover:bg-[#7a9572] text-white py-1.5 px-2 rounded-lg font-medium transition active:scale-95 shadow-sm"
                  >
                    <PlusCircle className="h-3 w-3" />
                    Add Session
                  </button>
                </div>
              </div>
            );
          })}
          {assignedClassesList.length === 0 && (
            <div className="col-span-3 text-center py-12 bg-white rounded-2xl border border-slate-100 text-slate-400 text-xs">
              No teaching assignments found for you. Please contact Department HOD to allocate subjects.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Conducted History */}
      {activeTab === 'history' && !editingSessionId && (
        <div className="bg-white rounded-2xl shadow-sm border border-natural-sand overflow-hidden">
          <div className="px-6 py-5 border-b border-natural-cream flex items-center justify-between">
            <h3 className="text-lg font-serif font-medium text-natural-dark">Class Session Conducted Logs</h3>
            <span className="text-xs bg-natural-clay text-natural-muted px-2.5 py-1 rounded border border-natural-cream font-semibold">{sessions.length} total sessions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-natural-cream text-natural-muted text-[11px] font-bold uppercase tracking-wider bg-natural-clay/35">
                  <th className="py-3 pl-6">Date</th>
                  <th className="py-3">Subject & Sec</th>
                  <th className="py-3 text-center">Attendance</th>
                  <th className="py-3 pr-6 text-center w-24">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {sessions.map((sess) => {
                  const ta = assignments.find(t => t.id === sess.assignmentId);
                  const subject = ta?.offering?.deptSubject?.subject;
                  const section = ta?.section;

                  // Count present vs absent students
                  const sAtt = sessionAttendance[sess.id] || [];
                  const presentCount = sAtt.filter((a: any) => a.status === 'PRESENT' || a.status === 'LATE' || a.status === 'EXCUSED').length;
                  const totalCount = sAtt.length;
                  const isExpanded = expandedSessionId === sess.id;

                  return (
                    <React.Fragment key={sess.id}>
                      <tr 
                        onClick={() => handleExpandSession(sess.id)}
                        className="hover:bg-slate-50/50 transition cursor-pointer"
                      >
                        <td className="py-3.5 pl-6 font-mono font-semibold text-natural-dark">
                          {sess.sessionDate ? new Date(sess.sessionDate).toISOString().split('T')[0] : 'N/A'}
                        </td>
                        <td className="py-3.5">
                          <div className="font-bold text-slate-800">{subject?.name || 'Unknown'}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{subject?.code} • {section?.name}</div>
                        </td>
                        <td className="py-3.5 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                            totalCount > 0 && presentCount === totalCount ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-150/70 text-slate-700 border border-slate-200'
                          }`}>
                            {totalCount > 0 ? `${presentCount} / ${totalCount} Present` : 'Not loaded'}
                          </span>
                        </td>
                        <td className="py-3.5 text-center pr-6">
                          <button
                            type="button"
                            className="text-natural-muted hover:text-natural-dark transition p-1 inline-flex items-center gap-1.5"
                          >
                            <span className="text-[10px] uppercase font-bold tracking-wider">{isExpanded ? 'Hide' : 'View'}</span>
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-natural-clay/10">
                          <td colSpan={4} className="p-5 pl-8 border-l-2 border-[#8AA682]">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 leading-relaxed">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Time & Duration</span>
                                <div className="text-xs font-semibold text-natural-dark flex items-center gap-1.5 font-mono">
                                  <Clock className="h-4 w-4 text-natural-muted" />
                                  {new Date(sess.startTime).toISOString().substr(11, 5)} - {new Date(sess.endTime).toISOString().substr(11, 5)}
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono block mt-1">Session ID: {sess.id}</span>
                              </div>

                              <div className="md:col-span-2">
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Covered Lesson / Topic</span>
                                <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-natural-sand font-medium">
                                  {sess.topic || <span className="text-slate-400 italic">No syllabus/lesson details specified for this slot.</span>}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-natural-cream flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <span className="text-[11px] text-natural-muted">
                                Registered attendance values can only be rectified under faculty signature logs.
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenMarker(sess);
                                  }}
                                  className="text-[11px] bg-[#8AA682] text-white hover:bg-[#7a9572] px-4 py-2 font-bold rounded-lg shadow-sm transition active:scale-95"
                                >
                                  Mark & Edit Attendance Sheet
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSession(sess.id);
                                  }}
                                  className="text-[11px] bg-rose-50 text-rose-700 hover:bg-rose-100 px-3 py-2 font-bold rounded-lg transition"
                                  title="Delete Session"
                                >
                                  <Trash2 className="h-3.5 w-3.5 inline mr-1" />
                                  Delete
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Audit Trail Logs */}
      {activeTab === 'audit' && !editingSessionId && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-800">My Attendance Edits Audit Trail</h3>
            <p className="text-xs text-slate-500">Every edit made to existing student attendance states is archived below securely</p>
          </div>

          <div className="space-y-3">
            {audits.map((aud) => {
              const u = aud.attendance?.student?.user;
              const usn = aud.attendance?.student?.usn;
              const sess = aud.attendance?.session;
              const sessDate = sess?.sessionDate ? new Date(sess.sessionDate).toISOString().split('T')[0] : 'N/A';
              
              return (
                <div key={aud.id} className="p-4 bg-slate-50/50 rounded-xl border border-slate-200/60 text-xs flex justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 text-slate-400" />
                      <span className="font-bold text-slate-800">{u?.name || 'Student'}</span>
                      <span className="font-mono text-[10px] text-slate-400">({usn})</span>
                    </div>

                    <div className="text-[10px] text-slate-500 font-mono mt-1">
                      Session Date: {sessDate} | Modified on {new Date(aud.changedAt).toLocaleString()}
                    </div>

                    <div className="text-[11px] text-slate-600 mt-2 font-medium">
                      Justification: <span className="font-normal text-slate-500 italic">"{aud.reason || 'Not specified'}"</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 flex flex-col justify-center">
                    <div className="flex items-center gap-1 text-[10px] font-bold justify-end">
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">{aud.oldStatus}</span>
                      <span>→</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#8AA682] text-white">{aud.newStatus}</span>
                    </div>
                    <div className="text-[9px] text-slate-400 font-mono mt-1">ID: {aud.id.substring(0, 12)}...</div>
                  </div>
                </div>
              );
            })}

            {audits.length === 0 && (
              <div className="text-center py-12 text-slate-400 text-xs">
                No attendance edit histories saved yet in this academic cycle.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Previous Semester */}
      {activeTab === 'previous' && !editingSessionId && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Historical Semester Sheets</h3>
              <p className="text-xs text-slate-500">Read-only historical attendance summaries of subjects you taught</p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Select Past Semester:</span>
              <select
                className="text-xs bg-slate-50 border border-slate-300 rounded-md py-1 px-2 focus:outline-none"
                value={selectedSemesterView}
                onChange={(e) => setSelectedSemesterView(Number(e.target.value))}
              >
                <option value={5}>Semester 5 (AY 2024-25)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 pl-4">Subject Detail</th>
                  <th className="py-3 text-center">Sem Capacity / Section</th>
                  <th className="py-3 text-right pr-4">Scope</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                <tr className="hover:bg-slate-50/50 transition">
                  <td className="py-3 pl-4">
                    <div className="font-bold text-slate-700">Database Management Systems</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">CS501 • CORE (4 Credits)</div>
                  </td>
                  <td className="py-3 text-center font-mono">Sec A (60 Capacity)</td>
                  <td className="py-3 text-right pr-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600 font-bold uppercase tracking-wider">Historical Read</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAILED ATTENDANCE MARKER PANEL */}
      {editingSessionId && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-[#8AA682]/80 animate-fade-in relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-6">
            <div>
              <div className="text-xs font-semibold text-[#8AA682]">Marking Attendance Sheet</div>
              <h3 className="text-lg font-bold text-slate-800">
                {(() => {
                  const s = sessions.find(x => x.id === editingSessionId);
                  const ta = assignments.find(t => t.id === s?.assignmentId);
                  const subject = ta?.offering?.deptSubject?.subject;
                  const sec = ta?.section;
                  const dateStr = s?.sessionDate ? new Date(s.sessionDate).toISOString().split('T')[0] : '';
                  return `${subject?.name} (${subject?.code}) • ${sec?.name || 'Sec'} (Date: ${dateStr})`;
                })()}
              </h3>
            </div>

            {/* Bulk Actions */}
            <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200 shrink-0">
              <span className="text-[10px] text-slate-500 px-1 font-semibold mr-1.5">BULK APPLY:</span>
              <button
                type="button"
                onClick={() => handleBulkMark('PRESENT')}
                className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1.5 rounded"
              >
                All Present
              </button>
              <button
                type="button"
                onClick={() => handleBulkMark('ABSENT')}
                className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2.5 py-1.5 rounded"
              >
                All Absent
              </button>
            </div>
          </div>

          {/* Student attendance roster list */}
          <div className="space-y-3">
            {(() => {
              const s = sessions.find(x => x.id === editingSessionId);
              const ta = assignments.find(t => t.id === s?.assignmentId);
              if (!ta) return <p className="text-xs text-slate-400">Class mapping issues.</p>;

              const students = ta.section?.students || [];

              return students.map((st: any, i: number) => {
                const currentDraft = draftAttendance[st.id] || { status: 'ABSENT', remarks: '' };
                const isPresent = currentDraft.status === 'PRESENT';

                return (
                  <div key={st.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-4">
                      <div className="h-8 w-8 rounded-full bg-[#8AA682]/10 text-[#8AA682] flex items-center justify-center text-xs font-bold font-mono">
                        {i + 1}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-800">{st.user?.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{st.usn}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
                        <button
                          onClick={() => handleSingleStatusChange(st.id, 'PRESENT')}
                          className={`px-4 py-1.5 text-[11px] font-bold transition ${
                            isPresent ? 'bg-emerald-500 text-white' : 'hover:bg-slate-50 text-slate-500'
                          }`}
                        >
                          Present
                        </button>
                        <button
                          onClick={() => handleSingleStatusChange(st.id, 'ABSENT')}
                          className={`px-4 py-1.5 text-[11px] font-bold transition ${
                            !isPresent ? 'bg-rose-500 text-white' : 'hover:bg-slate-50 text-slate-500'
                          }`}
                        >
                          Absent
                        </button>
                      </div>

                      <input
                        type="text"
                        placeholder="Remarks..."
                        value={currentDraft.remarks}
                        onChange={(e) => handleSingleRemarkChange(st.id, e.target.value)}
                        className="w-32 sm:w-48 text-xs border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#8AA682] bg-white"
                      />
                    </div>
                  </div>
                );
              });
            })()}
          </div>

          {/* Save & Audit Section */}
          <div className="mt-8 pt-6 border-t border-slate-100 bg-slate-50 -mx-6 -mb-6 p-6 rounded-b-2xl">
            {showAuditFields && (
              <div className="mb-6">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Audit Justification Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  placeholder="E.g., Manual rectification, late arrival, system correction..."
                  className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-[#8AA682] focus:ring-1 focus:ring-[#8AA682]"
                  rows={2}
                />
                <p className="text-[10px] text-slate-400 mt-1.5">
                  Changing any existing state requires a brief justification for the permanent audit trail.
                </p>
              </div>
            )}
            
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setEditingSessionId(null);
                  setShowAuditFields(false);
                  setAuditReason('');
                }}
                className="px-5 py-2.5 text-sm font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
                disabled={isSubmitting}
              >
                Discard & Close
              </button>
              <button
                onClick={handleSaveAttendance}
                disabled={isSubmitting || (showAuditFields && !auditReason.trim())}
                className="px-6 py-2.5 text-sm font-bold bg-[#8AA682] text-white hover:bg-[#7a9572] rounded-xl shadow-sm transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Save Attendance Sheet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Add Class Session</h3>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mt-0.5">Automated Roster Pre-fill</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700">
                <Trash2 className="h-4 w-4" /> {/* Just using as close icon visually, or better X */}
              </button>
            </div>

            <form onSubmit={handleCreateSessionSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Select Subject & Section</label>
                <select 
                  required
                  value={sessionForm.assignmentId}
                  onChange={(e) => setSessionForm({...sessionForm, assignmentId: e.target.value})}
                  className="w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#8AA682]"
                >
                  {assignments.map(ta => (
                    <option key={ta.id} value={ta.id}>
                      {ta.offering?.deptSubject?.subject?.name} - {ta.section?.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Date</label>
                  <input 
                    type="date"
                    required
                    value={sessionForm.date}
                    onChange={(e) => setSessionForm({...sessionForm, date: e.target.value})}
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#8AA682]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Hours / Credits</label>
                  <input 
                    type="number"
                    min="1"
                    max="4"
                    required
                    value={sessionForm.hours}
                    onChange={(e) => setSessionForm({...sessionForm, hours: Number(e.target.value)})}
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#8AA682]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Start Time</label>
                  <input 
                    type="time"
                    required
                    value={sessionForm.startTime}
                    onChange={(e) => setSessionForm({...sessionForm, startTime: e.target.value})}
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#8AA682]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">End Time</label>
                  <input 
                    type="time"
                    required
                    value={sessionForm.endTime}
                    onChange={(e) => setSessionForm({...sessionForm, endTime: e.target.value})}
                    className="w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#8AA682]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Topic / Lesson (Optional)</label>
                <input 
                  type="text"
                  placeholder="e.g., Intro to Neural Networks"
                  value={sessionForm.topic}
                  onChange={(e) => setSessionForm({...sessionForm, topic: e.target.value})}
                  className="w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#8AA682]"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 text-sm font-bold text-white bg-[#8AA682] hover:bg-[#7a9572] rounded-lg shadow-sm transition active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Create & Start Marking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
