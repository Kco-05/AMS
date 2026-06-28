/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { studentApi } from '../api/student';
import { Calendar, Download, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, BookOpen, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { Clock } from 'lucide-react';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // States for fetched data
  const [summaries, setSummaries] = useState<any[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [studentDetails, setStudentDetails] = useState({
    usn: 'Unknown',
    semester: 6,
    sectionName: 'Unknown',
    departmentName: 'Unknown'
  });

  const [selectedSemester, setSelectedSemester] = useState<number>(6);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(5); 

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        
        const [attData, sumData] = await Promise.all([
          studentApi.getAttendance(),
          studentApi.getAttendanceSummary()
        ]);
        
        // Mismatch 4 fix: the live-computed summary has no `semester` field;
        // derive it from deptSubject.semester on each record and attach it.
        // Also fix Mismatch 6: use subject.id as a stable key instead of
        // the non-existent sum.id.
        const rawSummary: any[] = sumData.summary ?? [];

        // Build a subject-id → semester map from the attendance records
        // so we can annotate each summary entry with the correct semester.
        const subjectSemesterMap = new Map<string, number>();
        for (const att of attData.records as any[]) {
          const ds = att.session?.assignment?.offering?.deptSubject;
          if (ds?.subject?.id) {
            subjectSemesterMap.set(ds.subject.id, ds.semester);
          }
        }

        const annotatedSummary = rawSummary.map((s: any) => ({
          ...s,
          // Use subject.id as a stable row key (fixes Mismatch 6)
          id: s.id ?? s.subject?.id ?? s.subject?.code,
          // Attach semester derived from attendance data (fixes Mismatch 4)
          semester: s.semester ?? subjectSemesterMap.get(s.subject?.id) ?? null,
        }));

        setSummaries(annotatedSummary);

        // Helper: extract HH:MM from a Prisma @db.Time value.
        // Prisma returns Time fields as ISO Date strings (e.g. "1970-01-01T08:30:00.000Z").
        // Mismatch 2 fix.
        function toHHMM(raw: string | null | undefined): string {
          if (!raw) return '';
          // If already HH:MM
          if (/^\d{2}:\d{2}$/.test(raw)) return raw;
          try {
            const d = new Date(raw);
            const h = String(d.getUTCHours()).padStart(2, '0');
            const m = String(d.getUTCMinutes()).padStart(2, '0');
            return `${h}:${m}`;
          } catch {
            return raw;
          }
        }

        const logs = (attData.records as any[]).map((att: any) => {
          const session = att.session;
          const assignment = session.assignment;
          const offering = assignment.offering;
          const ds = offering.deptSubject;
          const sub = ds.subject;

          // Mismatch 1 fix: Prisma maps session_date → sessionDate, not date.
          const rawDate: string | null | undefined = session.sessionDate;
          const date = rawDate ? rawDate.substring(0, 10) : '';

          // Mismatch 2 fix: extract HH:MM from Date objects.
          const startHHMM = toHHMM(session.startTime);
          const endHHMM = toHHMM(session.endTime);

          // Mismatch 3 fix: ClassSession has no `hours` column;
          // derive it from start/end times.
          let hours: number = 1;
          if (startHHMM && endHHMM) {
            const [sh, sm] = startHHMM.split(':').map(Number);
            const [eh, em] = endHHMM.split(':').map(Number);
            const diffMins = (eh * 60 + em) - (sh * 60 + sm);
            if (diffMins > 0) hours = Math.round(diffMins / 60);
          }

          return {
            sessionId: session.id,
            date,
            time: `${startHHMM} - ${endHHMM}`,
            hours,
            subjectCode: sub.code,
            subjectName: sub.name,
            semester: ds.semester,
            topic: session.topic || 'N/A',
            status: att.status,
            remarks: att.remarks || 'None',
            type: sub.type,
            credits: sub.credits
          };
        });

        setAttendanceLogs(logs);

        if ((attData.records as any[]).length > 0) {
          const first = attData.records[0] as any;
          const detectedSemester = first.student.currentSemester ?? first.student.semester ?? 6;
          setStudentDetails({
            usn: first.student.usn,
            semester: detectedSemester,
            sectionName: first.session.assignment.section.name,
            departmentName: first.session.assignment.offering.deptSubject.department.name
          });
          setSelectedSemester(detectedSemester);
        } else if (annotatedSummary.length > 0) {
          // Fallback: pick highest semester from summary
          const sems = annotatedSummary.map((s: any) => s.semester).filter(Boolean) as number[];
          if (sems.length > 0) setSelectedSemester(Math.max(...sems));
        }
        
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, []);

  // Mismatch 5 fix: derive available semesters from actual data rather than
  // assuming only currentSemester and currentSemester - 1.
  const availableSemesters = useMemo(() => {
    const semSet = new Set<number>();
    summaries.forEach(s => { if (s.semester != null) semSet.add(s.semester); });
    return Array.from(semSet).sort((a, b) => b - a); // descending
  }, [summaries]);

  const displayedSummaries = useMemo(() => {
    // Mismatch 4 fix: now that each summary entry carries a `semester` field
    // (annotated in the load effect above), the filter works correctly.
    return summaries.filter(s => s.semester === selectedSemester);
  }, [summaries, selectedSemester]);

  const calendarDays = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); 

    const daysList = [];

    for (let i = 0; i < firstDayIndex; i++) {
      daysList.push({ isBlank: true, dayNum: 0, dateStr: '' });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const formattedDay = day < 10 ? `0${day}` : `${day}`;
      const formattedMonth = (currentMonth + 1) < 10 ? `0${currentMonth + 1}` : `${currentMonth + 1}`;
      const dateStr = `${currentYear}-${formattedMonth}-${formattedDay}`;

      const sessionsOnDay = attendanceLogs.filter(log => log.date === dateStr);

      daysList.push({
        isBlank: false,
        dayNum: day,
        dateStr,
        sessions: sessionsOnDay,
        hasAbsence: sessionsOnDay.some(s => s.status === 'ABSENT'),
        hasLateness: sessionsOnDay.some(s => s.status === 'LATE'),
        hasExcused: sessionsOnDay.some(s => s.status === 'EXCUSED'),
        hasPresence: sessionsOnDay.some(s => s.status === 'PRESENT')
      });
    }

    return daysList;
  }, [currentYear, currentMonth, attendanceLogs]);

  const [selectedCalendarDay, setSelectedCalendarDay] = useState<any>(null);

  const handleExportCSV = () => {
    const headers = ['Date', 'Subject Code', 'Subject Name', 'Class Time', 'Hours Conducted', 'Attendance Status', 'Lesson Topic', 'Teacher Remarks'];
    const rows = attendanceLogs
      .filter(log => log.semester === selectedSemester)
      .map(log => [
        log.date,
        log.subjectCode,
        `"${log.subjectName.replace(/"/g, '""')}"`,
        log.time,
        log.hours,
        log.status,
        `"${log.topic.replace(/"/g, '""')}"`,
        `"${log.remarks.replace(/"/g, '""')}"`
      ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Attendance_Log_${user?.name}_Sem${selectedSemester}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 text-natural-muted animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm flex items-start gap-3 border border-red-100">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-natural-sand">
        <div>
          <span className="text-xs font-semibold text-[#8AA682] bg-[#8AA682]/15 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Student Portal
          </span>
          <h2 className="text-3xl font-serif font-medium text-natural-dark mt-2">
            Welcome, {user?.name}
          </h2>
          <p className="text-xs text-natural-muted mt-1">
            USN: <span className="font-mono font-semibold text-natural-dark">{studentDetails.usn}</span> | Dept: {studentDetails.departmentName} | Section: {studentDetails.sectionName} | Semester: {studentDetails.semester}
          </p>
        </div>
      </div>

      {/* Main Grid: Left Side sheets, Right Side Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        
        {/* LEFT COLUMN: Attendance Summary ("The Final Sheet") - Span 7 */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white rounded-2xl shadow-sm border border-natural-sand p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-natural-cream">
              <div>
                <h3 className="text-xl font-serif font-medium text-natural-dark">Attendance Summary Sheet</h3>
                <p className="text-xs text-natural-muted">Official academic percentage requirements</p>
              </div>

              {/* Semester Switcher Tabs — generated from backend data (Mismatch 5 fix) */}
              <div className="flex items-center gap-1.5 bg-natural-clay p-1 rounded-lg border border-natural-cream">
                {availableSemesters.map((sem) => (
                  <button
                    key={sem}
                    onClick={() => setSelectedSemester(sem)}
                    className={`text-xs px-3 py-1.5 rounded-md font-medium transition-all ${
                      selectedSemester === sem
                        ? 'bg-white text-natural-dark shadow-sm'
                        : 'text-natural-muted hover:bg-natural-sand/20'
                    }`}
                  >
                    Sem {sem} {sem === studentDetails.semester && '(Current)'}
                  </button>
                ))}
                {availableSemesters.length === 0 && (
                  <span className="text-xs px-3 py-1.5 text-natural-muted">Sem {studentDetails.semester} (Current)</span>
                )}
              </div>
            </div>

            {/* Attendance metrics overview */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              {displayedSummaries.map((sum) => {
                const sub = sum.subject;
                if (!sub) return null;
                const isShortage = sum.percentage < 75;
                // Mismatch 6 fix: use stable subject-based id, not undefined sum.id
                const rowKey = sum.id ?? sub.id ?? sub.code;
                return (
                  <div key={rowKey} className={`p-4 rounded-xl border ${isShortage ? 'bg-[#C97B63]/5 border-[#C97B63]/25 text-[#C97B63]' : 'bg-[#8AA682]/5 border-[#8AA682]/25 text-natural-dark'}`}>
                    <div className="text-xs font-mono font-medium text-natural-muted mb-1 truncate">{sub.code}</div>
                    <div className="text-2xl font-bold font-mono">{Number(sum.percentage).toFixed(1)}%</div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] text-natural-muted">{sum.classesAttended}/{sum.classesConducted} Hrs</span>
                      <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${isShortage ? 'bg-[#C97B63]/15 text-[#C97B63]' : 'bg-[#8AA682]/15 text-natural-forest'}`}>
                        {isShortage ? 'Shortage' : 'Eligible'}
                      </span>
                    </div>
                  </div>
                );
              })}
              {displayedSummaries.length === 0 && (
                <div className="col-span-3 text-center py-6 text-natural-muted text-xs">No records available for this semester.</div>
              )}
            </div>

            {/* Table layout of the sheet */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-natural-cream text-natural-muted text-[11px] font-bold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Subject Details</th>
                    <th className="pb-3 text-right">Percentage</th>
                    <th className="pb-3 text-right">Status</th>
                    <th className="pb-3 text-center w-12">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-natural-clay/50 text-xs text-natural-text">
                  {displayedSummaries.map((sum) => {
                    const sub = sum.subject;
                    if (!sub) return null;
                    const isShortage = sum.percentage < 75;
                    // Mismatch 6 fix: stable key
                    const rowKey = sum.id ?? sub.id ?? sub.code;
                    const isExpanded = expandedRowId === rowKey;
                    return (
                      <React.Fragment key={rowKey}>
                        <tr 
                          onClick={() => setExpandedRowId(isExpanded ? null : rowKey)}
                          className="hover:bg-natural-clay/30 transition cursor-pointer"
                        >
                          <td className="py-3.5 pl-2">
                            <div className="font-semibold text-natural-dark">{sub.name}</div>
                            <div className="text-[10px] text-natural-muted font-mono">{sub.code}</div>
                          </td>
                          <td className="py-3.5 text-right font-mono font-bold text-natural-dark text-sm">
                            {Number(sum.percentage).toFixed(1)}%
                          </td>
                          <td className="py-3.5 text-right">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded ${
                              isShortage ? 'bg-[#C97B63]/10 text-[#C97B63] border border-[#C97B63]/10' : 'bg-[#8AA682]/10 text-natural-forest border border-[#8AA682]/10'
                            }`}>
                              {isShortage ? (
                                <>
                                  <AlertTriangle className="h-3 w-3" />
                                  shortage (&lt;75%)
                                  </>
                              ) : (
                                <>
                                  <CheckCircle2 className="h-3 w-3" />
                                  eligible
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-3.5 text-center">
                            <button
                              type="button"
                              className="text-natural-muted hover:text-natural-dark transition p-1"
                              aria-label="Toggle details"
                            >
                              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-natural-clay/15">
                            <td colSpan={4} className="p-4 border-l-2 border-[#8AA682]">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium">
                                <div className="space-y-1">
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Course Type</span>
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${sub.type === 'CORE' ? 'bg-natural-sage/10 text-natural-forest border border-natural-sage/20' : 'bg-natural-clay text-natural-muted border border-natural-sand'}`}>
                                    {sub.type}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Credit Hours</span>
                                  <span className="text-natural-dark font-mono font-semibold">{sub.credits} Credits</span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Conducted Hours</span>
                                  <span className="text-natural-dark font-mono font-semibold">{sum.classesConducted} hrs</span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Attended Hours</span>
                                  <span className="text-natural-forest font-mono font-bold">{sum.classesAttended} hrs</span>
                                </div>
                              </div>
                              <div className="mt-3 pt-3 border-t border-natural-cream flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-natural-muted">
                                <div>
                                  Required range threshold: <b>75% attendance rate</b>.
                                </div>
                                {isShortage ? (
                                  <div className="text-[#C97B63] font-semibold flex items-center gap-1">
                                    <AlertTriangle className="h-3.5 w-3.5" /> At risk of shortage penalty
                                  </div>
                                ) : (
                                  <div className="text-natural-forest font-semibold flex items-center gap-1">
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Compliant with academic regulations
                                  </div>
                                )}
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

            {/* CSV Exporter Container */}
            <div className="mt-6 flex justify-between items-center bg-natural-clay p-4 rounded-xl border border-natural-cream">
              <div className="text-[11px] text-natural-muted max-w-[70%]">
                Need details of daily sessions? Export complete logs to CSV format.
              </div>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 text-xs bg-[#8AA682] hover:bg-[#7a9572] text-white font-semibold px-4 py-2 rounded-lg transition shadow-sm active:scale-95 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Active Attendance Warnings if any */}
          {displayedSummaries.some(s => s.percentage < 75) && (
            <div className="bg-[#C97B63]/10 border border-[#C97B63]/25 p-4 rounded-2xl flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#C97B63] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#C97B63] uppercase tracking-wider font-mono">Immediate Attendance Alert</h4>
                <p className="text-[11px] text-[#C97B63] mt-0.5 leading-relaxed">
                  Your attendance is currently below the required 75% threshold in one or more subjects. Please consult the respective instructors to discuss corrective actions before semester registrations close.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Interactive Month Calendar - Span 5 */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white rounded-2xl shadow-sm border border-natural-sand p-6 md:p-8">
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-natural-cream">
              <div>
                <h3 className="text-xl font-serif font-medium text-natural-dark">Attendance Calendar</h3>
                <p className="text-xs text-natural-muted">Academic Term View</p>
              </div>

              {/* Month/Year selector controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    if (currentMonth === 0) {
                      setCurrentMonth(11);
                      setCurrentYear(y => y - 1);
                    } else {
                      setCurrentMonth(m => m - 1);
                    }
                  }}
                  className="p-1 rounded-md hover:bg-natural-clay border border-natural-cream text-natural-text cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-semibold text-natural-dark font-mono bg-natural-clay px-2.1 py-1 rounded border border-natural-cream">
                  {monthNames[currentMonth]} {currentYear}
                </span>
                <button
                  onClick={() => {
                    if (currentMonth === 11) {
                      setCurrentMonth(0);
                      setCurrentYear(y => y + 1);
                    } else {
                      setCurrentMonth(m => m + 1);
                    }
                  }}
                  className="p-1 rounded-md hover:bg-natural-clay border border-natural-cream text-natural-text cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Days Legend */}
            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, ix) => (
                <div key={ix} className="text-[10px] font-bold text-natural-muted py-1">{day}</div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                if (day.isBlank) {
                  return <div key={`blank-${idx}`} className="aspect-square bg-natural-clay/20 rounded-lg"></div>;
                }

                let bgStyle = 'bg-natural-clay/50 text-natural-text hover:bg-natural-clay border border-transparent';
                let indicatorDot = null;

                if (day.sessions.length > 0) {
                  if (day.hasAbsence) {
                    bgStyle = 'bg-[#C97B63]/15 text-[#C97B63] border border-[#C97B63]/40 font-semibold shadow-sm hover:bg-[#C97B63]/25';
                    indicatorDot = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-[#C97B63] animate-pulse"></span>;
                  } else if (day.hasExcused) {
                    bgStyle = 'bg-natural-sand/40 text-natural-text border border-natural-sand font-semibold hover:bg-natural-sand/60';
                    indicatorDot = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-natural-muted"></span>;
                  } else if (day.hasLateness && !day.hasAbsence) {
                    bgStyle = 'bg-[#E5E0D8] text-natural-dark border border-natural-cream font-semibold hover:bg-natural-sand';
                    indicatorDot = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-[#8AA682]"></span>;
                  } else if (day.hasPresence) {
                    bgStyle = 'bg-[#8AA682]/15 text-natural-forest border border-[#8AA682]/40 font-semibold hover:bg-[#8AA682]/25';
                    indicatorDot = <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-[#8AA682]"></span>;
                  }
                }

                const isSelected = selectedCalendarDay?.dateStr === day.dateStr;

                return (
                  <button
                    key={`day-${day.dayNum}`}
                    onClick={() => {
                      if (day.sessions.length > 0) {
                        setSelectedCalendarDay(day);
                      } else {
                        setSelectedCalendarDay(null);
                      }
                    }}
                    disabled={day.sessions.length === 0}
                    className={`aspect-square relative rounded-lg flex flex-col items-center justify-center text-xs transition duration-150 ${bgStyle} ${
                      isSelected ? 'ring-2 ring-[#8AA682] scale-102 z-10' : ''
                    } ${day.sessions.length === 0 ? 'text-natural-sand pointer-events-none cursor-default opacity-40' : 'cursor-pointer'}`}
                  >
                    <span className="font-semibold text-[11px]">{day.dayNum}</span>
                    {indicatorDot}
                  </button>
                );
              })}
            </div>

            {/* Quick Legend Indicators */}
            <div className="flex items-center justify-between gap-1 mt-4 pt-4 border-t border-natural-cream text-[10px] text-natural-muted">
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#8AA682] inline-block"></span>
                <span>Present</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#C97B63] inline-block"></span>
                <span className="font-semibold text-[#C97B63]">Absent</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-natural-muted inline-block"></span>
                <span>Excused</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-natural-sand inline-block"></span>
                <span>Late</span>
              </div>
            </div>

            {/* Calendar Day Session Details Overlay or Placeholder */}
            <div className="mt-5 p-4 rounded-xl bg-natural-clay/60 border border-natural-cream">
              {selectedCalendarDay ? (
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-natural-sand">
                    <span className="text-xs font-bold text-natural-dark font-mono uppercase tracking-wider">
                      Sessions on {monthNames[currentMonth]} {selectedCalendarDay.dayNum}
                    </span>
                    <span className="text-[10px] text-natural-muted font-bold">
                      ({selectedCalendarDay.sessions.length} Class)
                    </span>
                  </div>

                  <div className="space-y-3">
                    {selectedCalendarDay.sessions.map((sess: any, k: number) => {
                      const isAbs = sess.status === 'ABSENT';
                      const isLate = sess.status === 'LATE';
                      const isExc = sess.status === 'EXCUSED';
                      return (
                        <div key={k} className={`p-2.5 rounded-lg border ${
                          isAbs ? 'bg-[#C97B63]/5 border-[#C97B63]/20' : isExc ? 'bg-natural-clay border-natural-cream' : 'bg-white border-natural-cream'
                        }`}>
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-natural-dark">{sess.subjectName}</h4>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              isAbs ? 'bg-[#C97B63]/15 text-[#C97B63]' : isLate ? 'bg-natural-sand text-natural-text' : isExc ? 'bg-natural-cream text-natural-muted' : 'bg-[#8AA682]/15 text-natural-forest'
                            }`}>
                              {sess.status}
                            </span>
                          </div>
                          
                          <div className="text-[10px] text-natural-muted font-mono mt-1 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <BookOpen className="h-3 w-3" />
                              {sess.subjectCode}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {sess.time} • ({sess.hours} hr)
                            </span>
                          </div>

                          <div className="text-[10px] text-natural-text mt-2 bg-natural-clay/40 px-2 py-1 rounded truncate border border-natural-cream/30">
                            <span className="font-semibold text-natural-muted">Topic:</span> {sess.topic}
                          </div>

                          {sess.remarks && sess.remarks !== 'None' && (
                            <div className="text-[10px] text-[#C97B63] font-semibold mt-1 pl-1 border-l-2 border-[#C97B63]">
                              Remarks: {sess.remarks}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <Calendar className="h-8 w-8 text-natural-sand mx-auto mb-2" />
                  <p className="text-xs font-semibold text-natural-text">Attendance Log Details</p>
                  <p className="text-[10px] text-natural-muted mt-1 max-w-[200px] mx-auto leading-relaxed">
                    Click any highlighted day in the grid above to inspect subject class, hours, topic, and session outcomes.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
