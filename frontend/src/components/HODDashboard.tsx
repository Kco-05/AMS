/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { User, Teacher } from '../types';
import { hodApi } from '../api/hod';
import { 
  Users, 
  Briefcase, 
  Sliders, 
  FileText, 
  ToggleLeft, 
  ToggleRight, 
  Download,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Sparkles,
  Lock,
  Plus
} from 'lucide-react';

interface HODDashboardProps {
  currentTeacherUser: User;
}

export default function HODDashboard({
  currentTeacherUser
}: HODDashboardProps) {

  const [hodTab, setHodTab] = useState<'overview' | 'assignments' | 'electives' | 'past'>('overview');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [expandedPastRowIdx, setExpandedPastRowIdx] = useState<number | null>(null);

  const [filterSem, setFilterSem] = useState<number>(6);
  const [filterSec, setFilterSec] = useState<string>('all');
  const [showOnlyLowAttendance, setShowOnlyLowAttendance] = useState(false);

  // Data States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [defaulterRecords, setDefaulterRecords] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);

  // Fetch data
  useEffect(() => {
    const fetchHodData = async () => {
      try {
        setLoading(true);
        // We pass threshold 100 to get everyone (since we changed backend to <= 100)
        const [dashRes, defaultersRes, auditsRes] = await Promise.all([
          hodApi.getDashboard(),
          hodApi.getAttendanceDefaulters(100),
          hodApi.getAttendanceAudits()
        ]);
        
        setDashboardData(dashRes);
        setDefaulterRecords(defaultersRes.students || []);
        setAudits(auditsRes.audits || []);
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Failed to load HOD data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchHodData();
  }, []);

  // Process flat defaulter records into student-grouped metrics
  const studentMetrics = useMemo(() => {
    if (!defaulterRecords.length) return [];
    
    const groups: Record<string, any> = {};
    
    defaulterRecords.forEach(record => {
      const studentId = record.student.id;
      if (!groups[studentId]) {
        groups[studentId] = {
          student: record.student,
          section: record.section,
          subjects: [],
          totalConducted: 0,
          totalAttended: 0,
        };
      }
      
      groups[studentId].subjects.push({
        subject: record.subject,
        conducted: record.classesConducted,
        attended: record.classesAttended,
        percentage: record.percentage
      });
      
      groups[studentId].totalConducted += record.classesConducted;
      groups[studentId].totalAttended += record.classesAttended;
    });
    
    return Object.values(groups).map((g: any) => {
      const avgPercentage = g.totalConducted > 0 
        ? Math.round((g.totalAttended / g.totalConducted) * 10000) / 100 
        : 100;
        
      const hasShortageSubject = g.subjects.some((s: any) => s.percentage < 75);
      
      return {
        ...g,
        avgPercentage,
        hasShortageSubject,
        isLowAttendanceOverall: avgPercentage < 75
      };
    });
  }, [defaulterRecords]);

  // Unique sections from the fetched records for the dropdown filter
  const deptSections = useMemo(() => {
    const sections = new Map();
    defaulterRecords.forEach(r => {
      if (!sections.has(r.section.id)) {
        sections.set(r.section.id, r.section);
      }
    });
    return Array.from(sections.values());
  }, [defaulterRecords]);

  // Apply UI filters to student metrics
  const filteredStudentMetrics = useMemo(() => {
    return studentMetrics.filter((m: any) => {
      // Assuming all fetched records are for the current semester context. 
      // If the backend returns mixed semesters, we would filter by m.section.semester === filterSem.
      if (m.section.semester && m.section.semester !== filterSem) return false;
      
      if (filterSec !== 'all' && m.section.id !== filterSec) return false;
      
      if (showOnlyLowAttendance && !m.hasShortageSubject && !m.isLowAttendanceOverall) return false;
      
      return true;
    });
  }, [studentMetrics, filterSem, filterSec, showOnlyLowAttendance]);

  // CSV Logger export for HOD
  const handleDeptCSVExport = () => {
    const headers = ['Student Name', 'USN', 'Section', 'Semester', 'Classes Conducted', 'Classes Attended', 'Overall Attendance %', 'Status'];
    const rows = filteredStudentMetrics.map((m: any) => {
      return [
        `"${m.student.name || 'Unknown'}"`,
        m.student.usn,
        m.section?.name || 'N/A',
        m.section?.semester || filterSem,
        m.totalConducted,
        m.totalAttended,
        `${m.avgPercentage}%`,
        m.avgPercentage >= 75 ? 'ELIGIBLE' : 'SHORTAGE'
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((e: any) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `HOD_DepartmentReport_Sem${filterSem}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-4 border-[#8AA682] border-t-transparent animate-spin" />
          <p className="text-natural-muted font-medium animate-pulse">Loading department data...</p>
        </div>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex flex-col items-center">
        <AlertCircle className="h-10 w-10 mb-4" />
        <h3 className="text-lg font-bold">Error Loading Dashboard</h3>
        <p className="mt-2">{error || 'Unknown error'}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-white rounded-lg shadow-sm font-semibold border border-red-200 hover:bg-red-50"
        >
          Try Again
        </button>
      </div>
    );
  }

  const departmentName = dashboardData.department?.name || 'Department';
  const deptCode = dashboardData.department?.code || 'DEPT';
  const stats = dashboardData.statistics || {};

  return (
    <div className="space-y-6">
      {/* Overview Card */}
      <div className="bg-natural-forest p-6 rounded-2xl text-white border border-transparent shadow-sm leading-normal">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold bg-[#8AA682]/25 text-natural-sage px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
              Department Administration (HOD)
            </span>
            <h2 className="text-3xl font-serif font-medium mt-2 text-white" id="hod_dept_title">
              {departmentName}
            </h2>
            <p className="text-xs text-natural-clay/80 mt-1 leading-relaxed">
              You possess additional administrative privileges for course offerings, instructor assignments, and student monitoring.
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 text-xs bg-[#2D362D] p-1.5 rounded-lg border border-white/5">
            <span className="px-2 font-mono text-natural-cream/60">Dept Code:</span>
            <span className="font-bold text-natural-sage pr-2">{deptCode}</span>
          </div>
        </div>

        {/* Global stats block */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <div>
            <div className="text-[10px] uppercase font-bold text-natural-sage tracking-wider">Students</div>
            <div className="text-xl font-mono font-bold mt-1">{stats.students || 0}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-natural-sage tracking-wider">Instructors</div>
            <div className="text-xl font-mono font-bold mt-1">{stats.teachers || 0}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-natural-sage tracking-wider">Sections</div>
            <div className="text-xl font-mono font-bold mt-1">{stats.sections || 0}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase font-bold text-natural-sage tracking-wider">Active Assignments</div>
            <div className="text-xl font-mono font-bold mt-1">{stats.teachingAssignments || 0}</div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs for HOD Operations */}
      <div className="flex border-b border-natural-sand">
        <button
          onClick={() => setHodTab('overview')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            hodTab === 'overview' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Users className="h-4 w-4 inline mr-1" />
          Department Student Overview
        </button>
        <button
          onClick={() => setHodTab('assignments')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            hodTab === 'assignments' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Briefcase className="h-4 w-4 inline mr-1" />
          Teaching Allocations
        </button>
        <button
          onClick={() => setHodTab('electives')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            hodTab === 'electives' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Sliders className="h-4 w-4 inline mr-1" />
          Elective Activation
        </button>
        <button
          onClick={() => setHodTab('past')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            hodTab === 'past' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <FileText className="h-4 w-4 inline mr-1" />
          Past Semester Summaries
        </button>
      </div>

      {/* SUB-TAB 1: Student Roster Overview with Threshold filter */}
      {hodTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-natural-sand">
            {/* Filtering Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-natural-cream mb-8">
              <div className="flex flex-wrap items-center gap-3">
                {/* Semester Select */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Semester</label>
                  <select
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium focus:outline-none"
                    value={filterSem}
                    onChange={(e) => setFilterSem(Number(e.target.value))}
                  >
                    <option value={6}>6th Semester (Current)</option>
                  </select>
                </div>

                {/* Section Select */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Section</label>
                  <select
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium focus:outline-none"
                    value={filterSec}
                    onChange={(e) => setFilterSec(e.target.value)}
                  >
                    <option value="all">All Sections</option>
                    {deptSections.map((sec: any) => (
                      <option key={sec.id} value={sec.id}>{sec.name}</option>
                    ))}
                  </select>
                </div>

                {/* Toggle: Low Attendance Only */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Filter Low Attendance</label>
                  <button
                    type="button"
                    onClick={() => setShowOnlyLowAttendance(!showOnlyLowAttendance)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition flex items-center gap-2 ${
                      showOnlyLowAttendance 
                        ? 'bg-rose-50 border-rose-200 text-rose-700' 
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {showOnlyLowAttendance ? <ToggleRight className="h-4 w-4 text-rose-500" /> : <ToggleLeft className="h-4 w-4" />}
                    Show below 75% Only
                  </button>
                </div>
              </div>

              {/* CSV button export */}
              <button
                onClick={handleDeptCSVExport}
                className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-900 text-white font-medium px-4 py-2.5 rounded-lg shadow-sm transition active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV Logs
              </button>
            </div>

            {/* Roster list */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 pl-4">Student Details</th>
                    <th className="py-3 text-center">Section</th>
                    <th className="py-3 text-right">Avg Attendance</th>
                    <th className="py-3 text-right">Warning Flags</th>
                    <th className="py-3 pr-4 text-center w-24">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudentMetrics.map((met: any) => {
                    const isExpanded = expandedStudentId === met.student.id;
                    return (
                      <React.Fragment key={met.student.id}>
                        <tr 
                          onClick={() => setExpandedStudentId(isExpanded ? null : met.student.id)}
                          className="hover:bg-slate-50/50 transition cursor-pointer"
                        >
                          <td className="py-3.5 pl-4">
                            <div className="font-bold text-slate-700">{met.student.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">USN: {met.student.usn}</div>
                          </td>
                          <td className="py-3.5 text-center font-semibold text-slate-600">
                            {met.section?.name || 'N/A'}
                          </td>
                          <td className="py-3.5 text-right font-bold text-sm font-mono">
                            <span className={met.avgPercentage < 75 ? 'text-rose-600' : 'text-slate-800'}>
                              {met.avgPercentage}%
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            {met.hasShortageSubject ? (
                              <span className="inline-block px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[9px] uppercase tracking-wide">
                                Subject Shortage
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[9px] uppercase tracking-wide">
                                Safe
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 text-center pr-4">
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
                            <td colSpan={5} className="p-5 pl-6 border-l-2 border-[#8AA682]">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 leading-relaxed mb-4">
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">General Info</span>
                                  <div className="text-xs text-slate-700 font-medium space-y-1">
                                    <p>Primary Department: <b className="text-slate-800">{deptCode} ({departmentName})</b></p>
                                  </div>
                                </div>
                                <div className="text-left sm:text-right">
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Academic Attendance Summary</span>
                                  <div className="text-xs text-slate-700 font-medium font-mono space-y-1">
                                    <p>Total conducted load: <b className="text-slate-800">{met.totalConducted} hrs</b></p>
                                    <p>Attended credit hours: <b className="text-emerald-700 font-bold">{met.totalAttended} hrs</b></p>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-2">Detailed Subject Performance Chart</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {met.subjects.map((sItem: any, idx: number) => {
                                    const sub = sItem.subject;
                                    const isLow = sItem.percentage < 75;
                                    return (
                                      <div 
                                        key={idx} 
                                        className={`p-3 rounded-lg border flex items-center justify-between gap-4 ${
                                          isLow ? 'bg-rose-50/50 border-rose-200 text-rose-800' : 'bg-white border-natural-sand text-slate-700'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div className="font-bold truncate text-[11px]">{sub.name}</div>
                                          <div className="text-[9px] font-mono opacity-85">{sub.code}</div>
                                        </div>
                                        <div className="text-right shrink-0">
                                          <div className={`font-mono font-bold text-xs ${isLow ? 'text-rose-600' : 'text-slate-800'}`}>
                                            {sItem.percentage}%
                                          </div>
                                          <div className="text-[8px] font-mono opacity-75">{sItem.attended}/{sItem.conducted} class</div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {filteredStudentMetrics.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-slate-400 italic">No student attendance logs found matching filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Teaching Assignment Allocator */}
      {hodTab === 'assignments' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 pb-3 border-b border-slate-100 mb-4 flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-natural-muted" />
            Current Academic Allocations
          </h3>
          <div className="text-center py-8 text-slate-400 text-xs">
            Teaching assignment modifications require additional backend integration. View-only statistics currently available.
          </div>
        </div>
      )}

      {/* SUB-TAB 3: Elective Management */}
      {hodTab === 'electives' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 leading-normal">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-800">Department Elective Offerings Activation</h3>
            <p className="text-xs text-slate-500">
              Only activated elective courses are offered as SemesterOfferings where students can log attendance.
            </p>
          </div>
          <div className="text-center py-8 text-slate-400 text-xs">
            Semester offering modifications require additional backend integration. View-only statistics currently available.
          </div>
        </div>
      )}

      {/* SUB-TAB 4: Past Semester Department view */}
      {hodTab === 'past' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 leading-normal">
          <div className="text-center py-8 text-slate-400 text-xs">
            Historical attendance retrieval requires additional backend integration. Current active semester only is supported.
          </div>
        </div>
      )}

    </div>
  );
}
