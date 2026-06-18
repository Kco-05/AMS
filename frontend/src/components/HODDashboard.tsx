/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Teacher, 
  User, 
  Student, 
  Section, 
  Subject, 
  Department, 
  TeachingAssignment, 
  SemesterOffering, 
  DepartmentSubject,
  ClassSession,
  Attendance
} from '../types';
import { calculateCurrentSummaries } from '../mockData';
import { 
  Users, 
  Layers, 
  UserCheck, 
  ToggleLeft, 
  ToggleRight, 
  Sliders, 
  FileText, 
  Filter, 
  Briefcase, 
  Lock, 
  Plus, 
  Sparkles,
  Download,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface HODDashboardProps {
  currentTeacher: Teacher;
  currentTeacherUser: User;
  allTeachers: Teacher[];
  allStudents: Student[];
  allUsers: User[];
  allSessions: ClassSession[];
  allAttendance: Attendance[];
  allSubjects: Subject[];
  allSections: Section[];
  allDepartments: Department[];
  allTeachingAssignments: TeachingAssignment[];
  allSemesterOfferings: SemesterOffering[];
  allDeptSubjects: DepartmentSubject[];
  onAddTeachingAssignment: (ta: TeachingAssignment) => void;
  onUpdateSemesterOffering: (offeringId: string, isActive: boolean) => void;
}

export default function HODDashboard({
  currentTeacher,
  currentTeacherUser,
  allTeachers,
  allStudents,
  allUsers,
  allSessions,
  allAttendance,
  allSubjects,
  allSections,
  allDepartments,
  allTeachingAssignments,
  allSemesterOfferings,
  allDeptSubjects,
  onAddTeachingAssignment,
  onUpdateSemesterOffering
}: HODDashboardProps) {

  // Active tab inside HOD panel
  const [hodTab, setHodTab] = useState<'overview' | 'assignments' | 'electives' | 'past'>('overview');

  // State to track expanded rows in HOD roster to de-congest tables
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  // State to track expanded rows in past historical summaries
  const [expandedPastRowIdx, setExpandedPastRowIdx] = useState<number | null>(null);

  // Filters for Department Overview
  const [filterSem, setFilterSem] = useState<number>(6);
  const [filterSec, setFilterSec] = useState<string>('all');
  const [showOnlyLowAttendance, setShowOnlyLowAttendance] = useState(false);

  // Teaching Assignment form inputs
  const [formTeacherId, setFormTeacherId] = useState('');
  const [formOfferingId, setFormOfferingId] = useState('');
  const [formSectionId, setFormSectionId] = useState('');

  // Department metadata
  const departmentName = currentTeacher.department_id === 'dept_cse' ? 'Computer Science & Engineering' : 'Electronics & Comm. Engineering';
  const deptCode = currentTeacher.department_id === 'dept_cse' ? 'CSE' : 'ECE';

  // Find all students belonging to the HOD's department
  // Based on section_id mapping to the department
  const deptSections = useMemo(() => {
    return allSections.filter(s => s.department_id === currentTeacher.department_id);
  }, [allSections, currentTeacher.department_id]);

  const deptSectionIds = useMemo(() => deptSections.map(s => s.id), [deptSections]);

  const departmentStudents = useMemo(() => {
    return allStudents.filter(s => deptSectionIds.includes(s.section_id));
  }, [allStudents, deptSectionIds]);

  // Combined stats of students in the department
  const studentMetrics = useMemo(() => {
    return departmentStudents.map(student => {
      const u = allUsers.find(user => user.id === student.user_id);
      const sec = allSections.find(s => s.id === student.section_id);

      // Calculates dynamic summaries for this student in current Sem 6
      const summaries = calculateCurrentSummaries(
        student.id,
        allStudents,
        allSessions,
        allAttendance,
        allTeachingAssignments,
        allSemesterOfferings,
        allDeptSubjects,
        allSubjects
      );

      // Average Attendance
      const totalConducted = summaries.reduce((acc, s) => acc + s.classes_conducted, 0);
      const totalAttended = summaries.reduce((acc, s) => acc + s.classes_attended, 0);
      const avgPercentage = totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 10000) / 100 : 100;

      // Check if they are short in any subject
      const hasShortageSubject = summaries.some(sum => sum.percentage < 75);

      return {
        student,
        user: u,
        section: sec,
        summaries,
        avgPercentage,
        hasShortageSubject,
        isLowAttendanceOverall: avgPercentage < 75
      };
    });
  }, [departmentStudents, allUsers, allSections, allStudents, allSessions, allAttendance, allTeachingAssignments, allSemesterOfferings, allDeptSubjects, allSubjects]);

  // Filtered department student list
  const filteredStudentMetrics = useMemo(() => {
    return studentMetrics.filter(m => {
      // Semester filter
      if (m.student.semester !== filterSem) return false;
      // Section filter
      if (filterSec !== 'all' && m.student.section_id !== filterSec) return false;
      // Low attendance filter (either average is low, or any single subject is below 75%)
      if (showOnlyLowAttendance && !m.hasShortageSubject && !m.isLowAttendanceOverall) return false;
      return true;
    });
  }, [studentMetrics, filterSem, filterSec, showOnlyLowAttendance]);

  // All department subjects defined by Admin
  const deptSubjects = useMemo(() => {
    return allDeptSubjects.filter(ds => ds.department_id === currentTeacher.department_id);
  }, [allDeptSubjects, currentTeacher.department_id]);

  // Active Offerings in Dept currently
  const deptOfferings = useMemo(() => {
    const dsIds = deptSubjects.map(ds => ds.id);
    return allSemesterOfferings.filter(o => dsIds.includes(o.dept_subject_id) && o.academic_year_id === 'ay_2');
  }, [allSemesterOfferings, deptSubjects]);

  // Elective Subjects defined for this general Department
  const electiveDeptSubjectsList = useMemo(() => {
    return deptSubjects.map(ds => {
      const sub = allSubjects.find(s => s.id === ds.subject_id);
      if (!sub || sub.type !== 'ELECTIVE') return null;

      const offering = allSemesterOfferings.find(
        o => o.dept_subject_id === ds.id && o.academic_year_id === 'ay_2'
      );

      return {
        deptSubject: ds,
        subject: sub,
        offering: offering
      };
    }).filter(Boolean);
  }, [deptSubjects, allSubjects, allSemesterOfferings]);

  // Teachers inside this specific department
  const deptTeachers = useMemo(() => {
    return allTeachers.filter(t => t.department_id === currentTeacher.department_id);
  }, [allTeachers, currentTeacher.department_id]);

  // Current Teaching Assignments for this department
  const deptTeachingAssignmentsList = useMemo(() => {
    const offeringIds = deptOfferings.map(o => o.id);
    return allTeachingAssignments.filter(
      ta => offeringIds.includes(ta.offering_id) && ta.academic_year_id === 'ay_2'
    );
  }, [allTeachingAssignments, deptOfferings]);

  // Setup form states default values
  React.useEffect(() => {
    if (deptTeachers.length > 0 && !formTeacherId) {
      setFormTeacherId(deptTeachers[0].id);
    }
    if (deptOfferings.length > 0 && !formOfferingId) {
      setFormOfferingId(deptOfferings[0].id);
    }
    if (deptSections.length > 0 && !formSectionId) {
      setFormSectionId(deptSections[0].id);
    }
  }, [deptTeachers, deptOfferings, deptSections, formTeacherId, formOfferingId, formSectionId]);

  // Handle assign teacher submit
  const handleAssignTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTeacherId || !formOfferingId || !formSectionId) return;

    // Check mapping constraints: taught unique?
    const exists = allTeachingAssignments.some(
      ta => ta.teacher_id === formTeacherId && 
            ta.offering_id === formOfferingId && 
            ta.section_id === formSectionId &&
            ta.academic_year_id === 'ay_2'
    );

    if (exists) {
      alert("This teacher assignment is already active.");
      return;
    }

    const newAssignment: TeachingAssignment = {
      id: `ta_hod_${Date.now()}`,
      teacher_id: formTeacherId,
      offering_id: formOfferingId,
      section_id: formSectionId,
      academic_year_id: 'ay_2',
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 10)
    };

    onAddTeachingAssignment(newAssignment);
  };

  // CSV Logger export for HOD
  const handleDeptCSVExport = () => {
    const headers = ['Student Name', 'USN', 'Section', 'Semester', 'Classes Conducted', 'Classes Attended', 'Overall Attendance %', 'Status'];
    const rows = filteredStudentMetrics.map(m => {
      let conductedSum = 0;
      let attendedSum = 0;
      m.summaries.forEach(s => {
        conductedSum += s.classes_conducted;
        attendedSum += s.classes_attended;
      });
      return [
        `"${m.user?.name || 'Unknown'}"`,
        m.student.usn,
        m.section?.name || 'N/A',
        m.student.semester,
        conductedSum,
        attendedSum,
        `${m.avgPercentage}%`,
        m.avgPercentage >= 75 ? 'ELIGIBLE' : 'SHORTAGE'
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `HOD_DepartmentReport_${deptCode}_Sem${filterSem}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
          Teaching Allocations ({deptTeachingAssignmentsList.length})
        </button>
        <button
          onClick={() => setHodTab('electives')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            hodTab === 'electives' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Sliders className="h-4 w-4 inline mr-1" />
          Elective Activation ({electiveDeptSubjectsList.length})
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
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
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
                    className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                    value={filterSec}
                    onChange={(e) => setFilterSec(e.target.value)}
                  >
                    <option value="all">All Sections</option>
                    {deptSections.map(sec => (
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
                  {filteredStudentMetrics.map((met) => {
                    const totalConducted = met.summaries.reduce((acc, s) => acc + s.classes_conducted, 0);
                    const totalAttended = met.summaries.reduce((acc, s) => acc + s.classes_attended, 0);
                    const isExpanded = expandedStudentId === met.student.id;
                    return (
                      <React.Fragment key={met.student.id}>
                        <tr 
                          onClick={() => setExpandedStudentId(isExpanded ? null : met.student.id)}
                          className="hover:bg-slate-50/50 transition cursor-pointer"
                        >
                          <td className="py-3.5 pl-4">
                            <div className="font-bold text-slate-700">{met.user?.name}</div>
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
                                    <p>Batch intake year: <b className="text-slate-800 font-mono">{met.student.batch_year}</b></p>
                                    <p>Primary Department: <b className="text-slate-800">{deptCode} ({departmentName})</b></p>
                                  </div>
                                </div>
                                <div className="text-left sm:text-right">
                                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Academic Attendance Summary</span>
                                  <div className="text-xs text-slate-700 font-medium font-mono space-y-1">
                                    <p>Total conducted load: <b className="text-slate-800">{totalConducted} hrs</b></p>
                                    <p>Attended credit hours: <b className="text-emerald-700 font-bold">{totalAttended} hrs</b></p>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-2">Detailed Subject Performance Chart</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {met.summaries.map(sum => {
                                    const sub = allSubjects.find(x => x.id === sum.subject_id);
                                    if (!sub) return null;
                                    const isLow = sum.percentage < 75;
                                    return (
                                      <div 
                                        key={sum.id} 
                                        className={`p-3 rounded-lg border flex items-center justify-between gap-4 ${
                                          isLow ? 'bg-rose-50/50 border-rose-200 text-rose-800' : 'bg-white border-natural-sand text-slate-700'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <div className="font-bold truncate text-[11px]">{sub.name}</div>
                                          <div className="text-[9px] font-mono opacity-85">{sub.code} • {sub.credits} Credits • {sub.type}</div>
                                        </div>
                                        <div className="text-right shrink-0">
                                          <div className={`font-mono font-bold text-xs ${isLow ? 'text-rose-600' : 'text-slate-800'}`}>
                                            {sum.percentage}%
                                          </div>
                                          <div className="text-[8px] font-mono opacity-75">{sum.classes_attended}/{sum.classes_conducted} class</div>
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Allocator Form */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 pb-3 border-b border-slate-100 mb-4 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-amber-500" />
              Allocate Teaching Assignment
            </h3>

            <form onSubmit={handleAssignTeacherSubmit} className="space-y-4 text-xs">
              
              {/* Select Teacher */}
              <div>
                <label className="block font-semibold text-slate-500 mb-1">Select Professor / Instructor</label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none"
                  value={formTeacherId}
                  onChange={(e) => setFormTeacherId(e.target.value)}
                  required
                >
                  {deptTeachers.map(t => {
                    const u = allUsers.find(user => user.id === t.user_id);
                    return (
                      <option key={t.id} value={t.id}>
                        {u?.name || 'Unknown'} ({t.designation})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Select Offering */}
              <div>
                <label className="block font-semibold text-slate-500 mb-1">Select Active Subject Offering</label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none"
                  value={formOfferingId}
                  onChange={(e) => setFormOfferingId(e.target.value)}
                  required
                >
                  {deptOfferings.map(o => {
                    const ds = allDeptSubjects.find(item => item.id === o.dept_subject_id);
                    const sub = allSubjects.find(s => s.id === ds?.subject_id);
                    return (
                      <option key={o.id} value={o.id}>
                        {sub?.code} - {sub?.name} (Semester {ds?.semester})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Select Section */}
              <div>
                <label className="block font-semibold text-slate-500 mb-1 font-mono">Teaching Section</label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none"
                  value={formSectionId}
                  onChange={(e) => setFormSectionId(e.target.value)}
                  required
                >
                  {deptSections.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Capacity: {s.capacity} students)
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold p-2.5 rounded-lg shadow-sm transition active:scale-98"
                >
                  Create Teaching Assignment Mapping
                </button>
              </div>
            </form>
          </div>

          {/* Existing Allocations Grid */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 pb-3 border-b border-slate-100 mb-4">
              Current Academic Allocations ({deptTeachingAssignmentsList.length})
            </h3>

            <div className="space-y-3">
              {deptTeachingAssignmentsList.map((ta) => {
                const teach = allTeachers.find(t => t.id === ta.teacher_id);
                const tu = allUsers.find(user => user.id === teach?.user_id);
                const offering = allSemesterOfferings.find(o => o.id === ta.offering_id);
                const ds = allDeptSubjects.find(item => item.id === offering?.dept_subject_id);
                const sub = allSubjects.find(s => s.id === ds?.subject_id);
                const sec = allSections.find(s => s.id === ta.section_id);

                return (
                  <div key={ta.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs flex justify-between items-center">
                    <div>
                      <div className="font-bold text-slate-800">{sub?.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Code: {sub?.code} | Target: {sec?.name} (Sem {ds?.semester})
                      </div>
                      <div className="text-[11px] text-amber-700 font-medium mt-1">
                        Instructor: {tu?.name || 'Prof'}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-bold uppercase tracking-wider">
                        Active
                      </span>
                      <div className="text-[9px] text-slate-400 font-mono mt-1">ID: {ta.id}</div>
                    </div>
                  </div>
                );
              })}

              {deptTeachingAssignmentsList.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-xs">No active teaching allocations mapping currently exists.</div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* SUB-TAB 3: Elective Management */}
      {hodTab === 'electives' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 leading-normal">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-800">Department Elective Offerings Activation</h3>
            <p className="text-xs text-slate-500">
              Only activated elective courses are offered as SemesterOfferings where students can log attendance. Toggle state to activate/deactivate courses.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {electiveDeptSubjectsList.map(({ deptSubject, subject, offering }) => {
              const isActive = offering?.is_active || false;
              return (
                <div key={deptSubject.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded">ELECTIVE</span>
                      <span className="text-[10px] text-slate-400 font-mono">{subject.code}</span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 mt-2">{subject.name}</h4>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                      Semester {deptSubject.semester} • Credits: {subject.credits}
                    </p>
                  </div>

                  <div className="shrink-0 flex flex-col items-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (offering) {
                          onUpdateSemesterOffering(offering.id, !isActive);
                        } else {
                          // create dynamic offering with off callback mapping if required, or alerts
                          alert("Select SemesterOffering placeholder is immutable from local sandbox.");
                        }
                      }}
                      className="transition active:scale-95 text-slate-600 focus:outline-none"
                    >
                      {isActive ? (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold bg-emerald-50 py-1 px-3 rounded-full border border-emerald-200">
                          <Sparkles className="h-4 w-4" />
                          Active
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold bg-slate-100 py-1 px-3 rounded-full border border-slate-200">
                          <Lock className="h-4 w-4" />
                          Deactivated
                        </div>
                      )}
                    </button>
                    <span className="text-[9px] text-slate-400 font-mono mt-1">Toggle Offering</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: Past Semester Department view */}
      {hodTab === 'past' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 leading-normal">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-5">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Historical Attendance Summary</h3>
              <p className="text-xs text-slate-500">View department-wide student final sheets from previous academic periods</p>
            </div>

            <span className="text-xs bg-slate-50 font-semibold text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200">
              Semester 5 (AY 2024-25)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 pl-4">Student Details</th>
                  <th className="py-3">Subject Name</th>
                  <th className="py-3 text-right">Attendance %</th>
                  <th className="py-3 text-right">Eligible Status</th>
                  <th className="py-3 pr-4 text-center w-24">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[
                  { name: 'Rahul Kumar', usn: '1NT21CS045', subject: 'Database Management Systems', code: 'CS501', cond: '40 hrs', att: '36 hrs', pct: '90.00%', eligible: true },
                  { name: 'Rahul Kumar', usn: '1NT21CS045', subject: 'Operating Systems', code: 'CS502', cond: '45 hrs', att: '31 hrs', pct: '68.88%', eligible: false },
                  { name: 'Anjali Rao', usn: '1NT21CS012', subject: 'Database Management Systems', code: 'CS501', cond: '40 hrs', att: '38 hrs', pct: '95.00%', eligible: true },
                  { name: 'Anjali Rao', usn: '1NT21CS012', subject: 'Operating Systems', code: 'CS502', cond: '45 hrs', att: '41 hrs', pct: '91.11%', eligible: true }
                ].map((item, idx) => {
                  const isExpanded = expandedPastRowIdx === idx;
                  return (
                    <React.Fragment key={idx}>
                      <tr 
                        onClick={() => setExpandedPastRowIdx(isExpanded ? null : idx)}
                        className={`hover:bg-slate-50/50 transition cursor-pointer ${!item.eligible ? 'bg-rose-50/20' : ''}`}
                      >
                        <td className="py-3.5 pl-4">
                          <div className="font-bold text-slate-700">{item.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{item.usn}</div>
                        </td>
                        <td className="py-3.5 text-slate-600 font-medium">
                          {item.subject}
                        </td>
                        <td className="py-3.5 text-right font-bold text-slate-750 font-mono text-sm leading-none">
                          {item.pct}
                        </td>
                        <td className="py-3.5 text-right">
                          <span className={`px-2.5 py-0.5 rounded font-bold text-[9px] ${item.eligible ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-100 text-rose-700 border border-rose-200'}`}>
                            {item.eligible ? 'ELIGIBLE' : 'SHORTAGE'}
                          </span>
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
                        <tr className="bg-natural-clay/10 text-xs">
                          <td colSpan={5} className="p-4 pl-6 border-l-2 border-[#8AA682]">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-medium leading-relaxed">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Course Code</span>
                                <span className="font-mono text-natural-dark font-semibold">{item.code}</span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Syllabus Scope</span>
                                <span className="text-natural-dark">Core Syllabus Offering</span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Lectures Conducted</span>
                                <span className="font-mono font-semibold text-natural-dark">{item.cond}</span>
                              </div>
                              <div>
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Lectures Attended</span>
                                <span className="font-mono font-bold text-emerald-700">{item.att}</span>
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

    </div>
  );
}
