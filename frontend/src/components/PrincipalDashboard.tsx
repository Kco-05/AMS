/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { User } from '../types';
import { principalApi } from '../api/principal';
import { 
  Building, 
  Users, 
  Sliders, 
  FileText,
  AlertTriangle, 
  CheckCircle, 
  Activity,
  Download,
  Info,
  AlertCircle
} from 'lucide-react';

interface PrincipalDashboardProps {
  currentPrincipalUser: User;
}

export default function PrincipalDashboard({
  currentPrincipalUser
}: PrincipalDashboardProps) {

  // Data States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [audits, setAudits] = useState<any[]>([]);

  // Tab state
  const [pTab, setPTab] = useState<'roster' | 'past_col'>('roster');

  // Selected Department Filter
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  
  // Fake filters to preserve UI
  const [filterSem, setFilterSem] = useState<number>(6);
  const [filterSecId, setFilterSecId] = useState<string>('all');
  const [pastDeptId, setPastDeptId] = useState<string>('');
  const [pastAcademicYear, setPastAcademicYear] = useState<string>('2025-2026');
  const [pastSemType, setPastSemType] = useState<'odd' | 'even'>('even');
  const [pastSelectedSpecificSem, setPastSelectedSpecificSem] = useState<number>(6);

  // Fetch data
  useEffect(() => {
    const fetchPrincipalData = async () => {
      try {
        setLoading(true);
        const [dashRes, auditsRes] = await Promise.all([
          principalApi.getDashboard(),
          principalApi.getAttendanceAudits()
        ]);
        
        setDashboardData(dashRes);
        setAudits(auditsRes.audits || []);
        
        // Setup initial default dept selections if data exists
        if (dashRes?.departmentBreakdown?.length > 0) {
          setSelectedDeptId(dashRes.departmentBreakdown[0].department.id);
          setPastDeptId(dashRes.departmentBreakdown[0].department.id);
        }
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Failed to load Principal data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchPrincipalData();
  }, []);

  const handleSemTypeChange = (type: 'odd' | 'even') => {
    setPastSemType(type);
    setPastSelectedSpecificSem(type === 'odd' ? 5 : 6);
  };

  const handlePrincipalExportCSV = () => {
    const headers = ['Department Code', 'Teachers', 'Students', 'Sections', 'Overall Attendance %'];
    const rows = (dashboardData?.departmentBreakdown || []).map((dept: any) => [
      dept.department.code,
      dept.teachers,
      dept.students,
      dept.sections,
      `${dept.attendance.percentage}%`
    ]);

    const csvContent = [headers.join(','), ...rows.map((e: any) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Principal_Institute_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Resolve current active selected department stats
  const activeDeptStats = useMemo(() => {
    if (!dashboardData || !dashboardData.departmentBreakdown) return null;
    return dashboardData.departmentBreakdown.find((d: any) => d.department.id === selectedDeptId);
  }, [dashboardData, selectedDeptId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-4 border-[#8AA682] border-t-transparent animate-spin" />
          <p className="text-natural-muted font-medium animate-pulse">Loading institutional analytics...</p>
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

  const { statistics, attendance, departmentBreakdown, currentAcademicYear } = dashboardData;

  return (
    <div className="space-y-6">

       {/* College head banner */}
      <div className="bg-natural-forest border border-transparent p-6 rounded-2xl text-white flex flex-col md:flex-row md:items-center justify-between gap-6 leading-normal">
        <div>
          <span className="text-xs font-semibold text-[#8AA682] bg-[#8AA682]/15 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Executive View (Principal)
          </span>
          <h2 className="text-3xl font-serif font-medium mt-2 text-white" id="principal_heading">
            Welcome, {currentPrincipalUser.name}
          </h2>
          <p className="text-xs text-natural-clay/80 mt-1 leading-relaxed">
            Directorate of Academics & Compliance | College Administration
          </p>
        </div>

        <div className="bg-[#2D362D] p-4 rounded-xl border border-white/5 shadow-inner flex flex-col gap-2 min-w-[200px]">
          <div className="text-left">
            <div className="text-xs font-bold text-natural-clay uppercase tracking-widest">Global Attendance</div>
            <div className="text-2xl font-mono font-bold text-[#8AA682] mt-1">{attendance.averageAttendance}%</div>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
            <div 
              className={`h-full ${attendance.averageAttendance >= 75 ? 'bg-[#8AA682]' : 'bg-rose-500'}`}
              style={{ width: `${Math.min(100, attendance.averageAttendance)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Global Institute Metrics Array */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-natural-sand flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[9px] uppercase font-bold text-natural-muted tracking-wider block">Departments</span>
            <div className="text-lg font-mono font-bold text-slate-800 mt-0.5">{statistics.departments}</div>
          </div>
          <Building className="h-6 w-6 text-[#8AA682]/40" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-natural-sand flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[9px] uppercase font-bold text-natural-muted tracking-wider block">Active Enrolled</span>
            <div className="text-lg font-mono font-bold text-slate-800 mt-0.5">{statistics.students}</div>
          </div>
          <Users className="h-6 w-6 text-[#8AA682]/40" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-natural-sand flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[9px] uppercase font-bold text-natural-muted tracking-wider block">Instructors</span>
            <div className="text-lg font-mono font-bold text-slate-800 mt-0.5">{statistics.teachers}</div>
          </div>
          <Users className="h-6 w-6 text-[#8AA682]/40" />
        </div>
        <div className="bg-white p-4 rounded-xl border border-natural-sand flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[9px] uppercase font-bold text-natural-muted tracking-wider block">Conducted Sessions</span>
            <div className="text-lg font-mono font-bold text-slate-800 mt-0.5">{statistics.classSessions}</div>
          </div>
          <Activity className="h-6 w-6 text-[#8AA682]/40" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-natural-sand">
        <button
          onClick={() => setPTab('roster')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            pTab === 'roster' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          College Departments Overview
        </button>
        <button
          onClick={() => setPTab('past_col')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            pTab === 'past_col' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          Past Semesters Compliance Sheets
        </button>
      </div>

      {/* TAB 1: Department Roster View */}
      {pTab === 'roster' && (
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-natural-sand">
          
          {/* Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-natural-cream mb-8">
            <div className="flex flex-wrap items-center gap-3">
              
              {/* Dept select buttons */}
              <div className="flex flex-col gap-1 mr-2">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Branch / Dept</span>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  {departmentBreakdown.map((deptData: any) => {
                    const isSelected = selectedDeptId === deptData.department.id;
                    return (
                      <button
                        key={deptData.department.id}
                        type="button"
                        onClick={() => setSelectedDeptId(deptData.department.id)}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all duration-150 cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-[#8AA682] text-white border-[#8AA682] shadow-sm font-bold'
                            : 'bg-white text-natural-muted border-natural-sand hover:text-natural-dark hover:bg-natural-clay/10'
                        }`}
                      >
                        <span className="opacity-70 font-mono text-[10px]">dep:</span>
                        <span className="font-mono uppercase">{deptData.department.code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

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

            </div>

            {/* CSV Spreadsheet Button */}
            <button
              onClick={handlePrincipalExportCSV}
              className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-900 text-white font-medium px-4 py-2.5 rounded-lg shadow-sm transition active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              Institute Report (CSV)
            </button>
          </div>

          {/* Complete Attendance Analysis Section */}
          {activeDeptStats && (
            <div className="bg-natural-clay/15 rounded-xl border border-[#8AA682]/20 p-5 mb-8 animate-fade-in relative">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-natural-sand pb-4 mb-5">
                <div>
                  <div className="text-[10px] font-bold text-[#8AA682] uppercase tracking-widest font-mono">
                    Principal Executive Compliance Report
                  </div>
                  <h3 className="text-base font-serif font-bold text-natural-dark mt-1 flex items-center gap-2">
                    <Building className="h-4 w-4 text-[#8AA682]" />
                    Attendance Profile: {activeDeptStats.department.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-medium bg-white text-slate-600 border border-natural-sand px-3 py-1.5 rounded-lg shadow-sm">
                  <span>Core Conformity Grade:</span>
                  <span className={`font-bold ${activeDeptStats.attendance.percentage >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {activeDeptStats.attendance.percentage >= 75 ? 'EXCELLENT' : 'CRITICAL WARNING'}
                  </span>
                </div>
              </div>

              {/* Stats Metrics Sub-grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                
                {/* Avg Attendance */}
                <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                  <div className={`p-3 rounded-lg ${activeDeptStats.attendance.percentage >= 75 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-850'}`}>
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Average Attendance</span>
                    <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                      {activeDeptStats.attendance.percentage}%
                    </div>
                    <span className="text-[9px] text-natural-muted">Department Overall</span>
                  </div>
                </div>

                {/* Total Cohort Students */}
                <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-indigo-50 text-indigo-800">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Students Enrolled</span>
                    <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                      {activeDeptStats.students} Students
                    </div>
                    <span className="text-[9px] text-natural-muted">Active Syllabus Intakes</span>
                  </div>
                </div>

                {/* Sections */}
                <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800">
                    <Sliders className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Sections & Teachers</span>
                    <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                      {activeDeptStats.sections} Secs
                    </div>
                    <span className="text-[9px] text-natural-muted">
                      Managed by {activeDeptStats.teachers} instructors
                    </span>
                  </div>
                </div>

                {/* Conducted class workload */}
                <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-amber-50 text-amber-800">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Total Logged Interactions</span>
                    <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                      {activeDeptStats.attendance.present + activeDeptStats.attendance.absent}
                    </div>
                    <span className="text-[9px] text-natural-muted font-mono">
                      {activeDeptStats.attendance.present} total presences
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Roster list placeholder */}
          <div className="text-center py-12 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-700 mb-2">Student Roster Detail</h4>
            <p className="text-xs text-slate-400 italic">
              Individual student rosters and section breakdowns require additional backend integration. Institutional and Department view-only statistics currently available.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: Past Semesters Compliance */}
      {pTab === 'past_col' && (
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-natural-sand leading-normal animate-fade-in">
          
          {/* Header Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-natural-cream mb-8">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Past Compliance Logs Archive</h3>
              <p className="text-xs text-slate-500">Read-only final compliance lists for any department in previous terms</p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              
              {/* Past Dept Buttons */}
              <div className="flex flex-col gap-1">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Branch / Dept</span>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  {departmentBreakdown.map((deptData: any) => {
                    const isSelected = pastDeptId === deptData.department.id;
                    return (
                      <button
                        key={deptData.department.id}
                        type="button"
                        onClick={() => setPastDeptId(deptData.department.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-[#8AA682] text-white border-[#8AA682] shadow-sm font-bold'
                            : 'bg-white text-natural-muted border-natural-sand hover:text-natural-dark hover:bg-natural-clay/10'
                        }`}
                      >
                        <span className="opacity-70 font-mono text-[10px]">dep:</span>
                        <span className="font-mono uppercase">{deptData.department.code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Choose Academic Year */}
              <div className="flex flex-col gap-1">
                <span className="block text-[10px] font-bold text-[#8AA682] uppercase tracking-wider">Academic Year</span>
                <select
                  className="text-xs bg-white border border-natural-sand rounded-lg p-2.5 font-bold cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#8AA682] shadow-sm text-slate-700 min-w-[155px]"
                  value={pastAcademicYear}
                  onChange={(e) => setPastAcademicYear(e.target.value)}
                >
                  <option value="2025-2026">2025-2026 (Current)</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2023-2024">2023-2024</option>
                  <option value="2022-2023">2022-2023</option>
                </select>
              </div>

              {/* Choose Semester Term Type (Custom Animated Slide Switch) */}
              <div className="flex flex-col gap-1">
                <span className="block text-[10px] font-bold text-[#8AA682] uppercase tracking-wider">Semester Term</span>
                <div className="flex items-center bg-slate-100 p-1 rounded-xl relative border border-slate-200 w-[190px] h-[38px] overflow-hidden select-none">
                  {/* Sliding selection background */}
                  <motion.div
                    className="absolute top-1 bottom-1 bg-[#8AA682] rounded-lg shadow-sm"
                    initial={false}
                    animate={{
                      left: pastSemType === 'odd' ? '4px' : '96px',
                      right: pastSemType === 'odd' ? '96px' : '4px',
                    }}
                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  />
                  <button
                    type="button"
                    onClick={() => handleSemTypeChange('odd')}
                    className={`relative z-10 w-1/2 text-center text-xs font-bold transition-colors duration-200 h-full flex items-center justify-center cursor-pointer ${
                      pastSemType === 'odd' ? 'text-white font-extrabold' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Odd Sems
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSemTypeChange('even')}
                    className={`relative z-10 w-1/2 text-center text-xs font-bold transition-colors duration-200 h-full flex items-center justify-center cursor-pointer ${
                      pastSemType === 'even' ? 'text-white font-extrabold' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Even Sems
                  </button>
                </div>
              </div>

              {/* Choose Specific Sub-Semester Picker (1,3,5,7 or 2,4,6,8) */}
              <div className="flex flex-col gap-1">
                <span className="block text-[10px] font-bold text-[#8AA682] uppercase tracking-wider">
                  Select Semester
                </span>
                <div className="flex items-center gap-1 bg-slate-50 border border-natural-sand p-1 rounded-xl h-[38px]">
                  {(pastSemType === 'odd' ? [1, 3, 5, 7] : [2, 4, 6, 8]).map((semNum) => {
                    const isSelected = pastSelectedSpecificSem === semNum;
                    return (
                      <button
                        key={semNum}
                        type="button"
                        onClick={() => setPastSelectedSpecificSem(semNum)}
                        className={`relative px-3 py-1 text-xs font-bold rounded-lg transition-all duration-200 cursor-pointer min-w-[34px] text-center ${
                          isSelected
                            ? 'bg-[#8AA682] text-white shadow-sm font-extrabold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/55'
                        }`}
                      >
                        {semNum}
                        {isSelected && (
                          <motion.span
                            layoutId="activeSubSemMarker2"
                            className="absolute inset-0 border-2 border-[#8AA682] rounded-lg pointer-events-none"
                            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

          <div className="text-center py-12 text-slate-400 text-xs">
            Historical attendance retrieval requires additional backend integration. Current active semester only is supported by the API.
          </div>
        </div>
      )}

    </div>
  );
}
