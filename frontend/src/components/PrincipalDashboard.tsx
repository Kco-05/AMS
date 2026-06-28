/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import { 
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
  Building, 
  Users, 
  Sliders, 
  FileText, 
  Filter, 
  AlertTriangle, 
  CheckCircle, 
  Activity,
  ArrowRight,
  Sparkles,
  Download,
  Info,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface PrincipalDashboardProps {
  currentPrincipalUser: User;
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
}

export default function PrincipalDashboard({
  currentPrincipalUser,
  allStudents,
  allUsers,
  allSessions,
  allAttendance,
  allSubjects,
  allSections,
  allDepartments,
  allTeachingAssignments,
  allSemesterOfferings,
  allDeptSubjects
}: PrincipalDashboardProps) {

  // Tab state
  const [pTab, setPTab] = useState<'roster' | 'past_col'>('roster');

  // Selected Department Filter (Default: CSE)
  const [selectedDeptId, setSelectedDeptId] = useState<string>('dept_cse');
  const [filterSem, setFilterSem] = useState<number>(6);
  const [filterSecId, setFilterSecId] = useState<string>('all');

  // Past Semesters Selection States
  const [pastDeptId, setPastDeptId] = useState<string>('dept_cse');
  const [pastAcademicYear, setPastAcademicYear] = useState<string>('2024-2025');
  const [pastSemType, setPastSemType] = useState<'odd' | 'even'>('odd');
  const [pastSelectedSpecificSem, setPastSelectedSpecificSem] = useState<number>(5);

  const getSemesterFriendlyLabel = useCallback((semNum: number) => {
    if (semNum === 1) return '1st Semester';
    if (semNum === 2) return '2nd Semester';
    if (semNum === 3) return '3rd Semester';
    if (semNum === 4) return '4th Semester';
    if (semNum === 5) return '5th Semester';
    if (semNum === 6) return '6th Semester';
    if (semNum === 7) return '7th Semester';
    if (semNum === 8) return '8th Semester';
    return `${semNum}th Semester`;
  }, []);

  const handleSemTypeChange = useCallback((type: 'odd' | 'even') => {
    setPastSemType(type);
    setPastSelectedSpecificSem(type === 'odd' ? 5 : 6);
    setExpandedPastColId(null);
  }, []);

  // Low Attendance Alerts Switch state (ON/OFF)
  const [enableAlerts, setEnableAlerts] = useState<boolean>(true);
  
  // State to track expanded rows in Principal roster
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

  // State to track expanded rows in Principal historical college summaries
  const [expandedPastColId, setExpandedPastColId] = useState<string | null>(null);

  // Highlighting specific student details state for alerts
  const [activeAlertDetailStudentId, setActiveAlertDetailStudentId] = useState<string | null>(null);

  // Temporary flashing highlight for targeted roster student
  const [highlightedStudentId, setHighlightedStudentId] = useState<string | null>(null);

  // Navigation handler to target student in active roster list directly
  const handleAlertStudentClick = useCallback((alertStudent: any) => {
    // 2. Set the department of the student
    if (alertStudent.department?.id) {
      setSelectedDeptId(alertStudent.department.id);
    }

    // 3. Set the semester filter of the student
    if (alertStudent.student?.semester) {
      setFilterSem(alertStudent.student.semester);
    }

    // 4. Set section filter to 'all' so they are guaranteed visible
    setFilterSecId('all');

    // 5. Expand the student row in the roster list
    setExpandedStudentId(alertStudent.student.id);

    // 6. Highlight the student row
    setHighlightedStudentId(alertStudent.student.id);

    // 7. Scroll smoothly to the element
    setTimeout(() => {
      const element = document.getElementById(`student-row-${alertStudent.student.id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);

    // Keep the dynamic micro-pulse for 3 seconds
    setTimeout(() => {
      setHighlightedStudentId(null);
    }, 3000);

    // Also select the active alert detail just in case they want both
    setActiveAlertDetailStudentId(alertStudent.student.id);
  }, [setSelectedDeptId, setFilterSem, setFilterSecId]);

  // Collect sections belonging to selected dept
  const filteredSections = useMemo(() => {
    return allSections.filter(s => s.department_id === selectedDeptId);
  }, [allSections, selectedDeptId]);

  // Dynamically collect semesters belonging to the selected department
  const availableSemesters = useMemo(() => {
    const sems = new Set<number>([5, 6]); // ensure both 5 and 6 exist as options
    allSections.forEach(s => {
      if (s.department_id === selectedDeptId) {
        sems.add(s.semester);
      }
    });
    return Array.from(sems).sort((a, b) => b - a);
  }, [allSections, selectedDeptId]);

  // Collect students belonging to selected dept
  const filteredStudents = useMemo(() => {
    const secIds = filteredSections.map(s => s.id);
    return allStudents.filter(s => secIds.includes(s.section_id));
  }, [allStudents, filteredSections]);

  // Compute stats for all students in the selected department
  const campusMetrics = useMemo(() => {
    return filteredStudents.map(student => {
      const u = allUsers.find(user => user.id === student.user_id);
      const sec = allSections.find(s => s.id === student.section_id);

      // Dynamically calculate summaries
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

      const totalConducted = summaries.reduce((acc, s) => acc + s.classes_conducted, 0);
      const totalAttended = summaries.reduce((acc, s) => acc + s.classes_attended, 0);
      const avgPercentage = totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 10000) / 100 : 100;

      // Identify if they have low attendance below 75% in ANY subject
      const shortageSubjects = summaries.filter(s => s.percentage < 75).map(s => {
        const sub = allSubjects.find(x => x.id === s.subject_id);
        return {
          code: sub?.code || 'SUB',
          name: sub?.name || 'Subject',
          percentage: s.percentage,
          attended: s.classes_attended,
          conducted: s.classes_conducted
        };
      });

      return {
        student,
        user: u,
        section: sec,
        summaries,
        avgPercentage,
        shortageSubjects,
        hasShortage: shortageSubjects.length > 0
      };
    });
  }, [filteredStudents, allUsers, allSections, allStudents, allSessions, allAttendance, allTeachingAssignments, allSemesterOfferings, allDeptSubjects, allSubjects]);

  // Filter campus metrics by semester and section
  const finalRosterList = useMemo(() => {
    return campusMetrics.filter(m => {
      if (m.student.semester !== filterSem) return false;
      if (filterSecId !== 'all' && m.student.section_id !== filterSecId) return false;
      return true;
    });
  }, [campusMetrics, filterSem, filterSecId]);

  // Dynamic deep department + semester complete compliance analytics
  const deptSemesterAnalysis = useMemo(() => {
    const studentsInDeptSem = campusMetrics.filter(m => m.student.semester === filterSem);
    
    if (studentsInDeptSem.length === 0) {
      return {
        totalStudents: 0,
        averageAttendance: 100,
        shortageCount: 0,
        shortageRate: 0,
        totalConductedHours: 0,
        totalAttendedHours: 0,
        sectionBreakdown: [],
        subjectBreakdown: []
      };
    }

    const totalStudents = studentsInDeptSem.length;
    let totalConductedHours = 0;
    let totalAttendedHours = 0;
    let shortageCount = 0;

    studentsInDeptSem.forEach(m => {
      const cond = m.summaries.reduce((sum, s) => sum + s.classes_conducted, 0);
      const att = m.summaries.reduce((sum, s) => sum + s.classes_attended, 0);
      totalConductedHours += cond;
      totalAttendedHours += att;
      if (m.hasShortage || m.avgPercentage < 75) {
        shortageCount++;
      }
    });

    const averageAttendance = totalConductedHours > 0 
      ? Math.round((totalAttendedHours / totalConductedHours) * 100) 
      : 100;

    const shortageRate = totalStudents > 0 ? Math.round((shortageCount / totalStudents) * 100) : 0;

    // Section-wise breakdowns
    const sectionBreakdown = filteredSections.map(sec => {
      const studentsInSec = studentsInDeptSem.filter(m => m.student.section_id === sec.id);
      if (studentsInSec.length === 0) return { secName: sec.name, avg: 0, count: 0 };
      
      let secConducted = 0;
      let secAttended = 0;
      studentsInSec.forEach(m => {
        secConducted += m.summaries.reduce((sum, s) => sum + s.classes_conducted, 0);
        secAttended += m.summaries.reduce((sum, s) => sum + s.classes_attended, 0);
      });
      const avg = secConducted > 0 ? Math.round((secAttended / secConducted) * 100) : 100;
      return {
        secName: sec.name,
        avg,
        count: studentsInSec.length
      };
    }).filter(s => s.count > 0);

    // Subject-wise performance
    const subjectMap: Record<string, { code: string, name: string, cond: number, att: number }> = {};
    studentsInDeptSem.forEach(m => {
      m.summaries.forEach(sum => {
        const sub = allSubjects.find(x => x.id === sum.subject_id);
        if (sub) {
          if (!subjectMap[sub.id]) {
            subjectMap[sub.id] = { code: sub.code, name: sub.name, cond: 0, att: 0 };
          }
          subjectMap[sub.id].cond += sum.classes_conducted;
          subjectMap[sub.id].att += sum.classes_attended;
        }
      });
    });

    const subjectBreakdown = Object.entries(subjectMap).map(([subId, data]) => {
      const avg = data.cond > 0 ? Math.round((data.att / data.cond) * 100) : 100;
      return {
        id: subId,
        code: data.code,
        name: data.name,
        avg,
        totalClasses: data.cond
      };
    }).sort((a, b) => b.avg - a.avg);

    return {
      totalStudents,
      averageAttendance,
      shortageCount,
      shortageRate,
      totalConductedHours,
      totalAttendedHours,
      sectionBreakdown,
      subjectBreakdown
    };
  }, [campusMetrics, filterSem, filteredSections, allSubjects]);

  // Past Semesters subjects resolver
  const getPastSubjects = useCallback((deptId: string, sem: number) => {
    const deptPrefixMap: Record<string, string> = {
      'dept_cse': 'CS',
      'dept_ece': 'EC',
      'dept_me': 'ME'
    };
    const prefix = deptPrefixMap[deptId] || 'GEN';
    
    // Standard descriptive names for CSE, ECE, ME subjects per semester
    const subjectsMap: Record<string, Record<number, Array<{ code: string, name: string, credits: number }>>> = {
      'dept_cse': {
        1: [
          { code: 'CS101', name: 'Computational Thinking with Python', credits: 4 },
          { code: 'CS102', name: 'Computer Concepts & C Programming', credits: 4 }
        ],
        2: [
          { code: 'CS201', name: 'Object Oriented Programming with C++', credits: 4 },
          { code: 'CS202', name: 'Discrete Mathematical Structures', credits: 4 }
        ],
        3: [
          { code: 'CS301', name: 'Data Structures & Applications', credits: 4 },
          { code: 'CS302', name: 'Logic Design & Analog Circuits', credits: 4 }
        ],
        4: [
          { code: 'CS401', name: 'Computer Org. & Architecture', credits: 4 },
          { code: 'CS402', name: 'Design & Analysis of Algorithms', credits: 4 }
        ],
        5: [
          { code: 'CS501', name: 'Database Management Systems', credits: 4 },
          { code: 'CS502', name: 'Operating Systems', credits: 4 }
        ],
        6: [
          { code: 'CS601', name: 'Computer Networks', credits: 4 },
          { code: 'CS602', name: 'Software Engineering', credits: 4 }
        ],
        7: [
          { code: 'CS701', name: 'Artificial Intelligence & Machine Learning', credits: 4 },
          { code: 'CS702', name: 'Cloud Computing & Virtualization', credits: 4 }
        ],
        8: [
          { code: 'CS801', name: 'Big Data & Business Web Analytics', credits: 4 },
          { code: 'CS802', name: 'Cryptography & Network Security', credits: 3 }
        ]
      },
      'dept_ece': {
        1: [
          { code: 'EC101', name: 'Basic Electrical Engineering', credits: 3 },
          { code: 'EC102', name: 'Basic Semiconductor Devices', credits: 3 }
        ],
        2: [
          { code: 'EC201', name: 'Electronic circuits & Network theory', credits: 4 },
          { code: 'EC202', name: 'Engineering Mathematics-II', credits: 4 }
        ],
        3: [
          { code: 'EC301', name: 'Network Synthesis and Analysis', credits: 4 },
          { code: 'EC302', name: 'Electronic Devices & Circuits', credits: 4 }
        ],
        4: [
          { code: 'EC401', name: 'Signals and Systems', credits: 4 },
          { code: 'EC402', name: 'Microcontrollers & Hardware', credits: 4 }
        ],
        5: [
          { code: 'EC501', name: 'Electromagnetic Field Theory', credits: 4 },
          { code: 'EC502', name: 'Analog Communication Systems', credits: 4 }
        ],
        6: [
          { code: 'EC601', name: 'Digital Communication Systems', credits: 4 },
          { code: 'EC602', name: 'Digital Signal Processing (DSP)', credits: 4 }
        ],
        7: [
          { code: 'EC701', name: 'VLSI Design & Technology', credits: 4 },
          { code: 'EC702', name: 'Wireless Communication Systems', credits: 4 }
        ],
        8: [
          { code: 'EC801', name: 'Fiber Optic Transceivers & Networks', credits: 4 },
          { code: 'EC802', name: 'Satellite Communications & Radar', credits: 3 }
        ]
      },
      'dept_me': {
        1: [
          { code: 'ME101', name: 'Elements of Civil Eng & Mechanics', credits: 3 },
          { code: 'ME102', name: 'Workshop Practice Laboratory', credits: 2 }
        ],
        2: [
          { code: 'ME201', name: 'Computer Aided Engineering Drawing', credits: 4 },
          { code: 'ME202', name: 'Basic Thermodynamics Engineering', credits: 4 }
        ],
        3: [
          { code: 'ME301', name: 'Mechanics of Materials', credits: 4 },
          { code: 'ME302', name: 'Metal Casting and Welding', credits: 3 }
        ],
        4: [
          { code: 'ME401', name: 'Applied Thermodynamics', credits: 4 },
          { code: 'ME402', name: 'Fluid Mechanics & Machinery', credits: 4 }
        ],
        5: [
          { code: 'ME501', name: 'Design of Machine Elements - I', credits: 4 },
          { code: 'ME502', name: 'Applied Turbo Machines Theory', credits: 4 }
        ],
        6: [
          { code: 'ME601', name: 'Design of Machine Elements - II', credits: 4 },
          { code: 'ME602', name: 'Finite Element Analysis Methods', credits: 4 }
        ],
        7: [
          { code: 'ME701', name: 'Control Engineering & Automation', credits: 4 },
          { code: 'ME702', name: 'Fluid Power Systems & CAD/CAM', credits: 4 }
        ],
        8: [
          { code: 'ME801', name: 'Operations Research & Management', credits: 4 },
          { code: 'ME802', name: 'Green Hydrogen Technology', credits: 3 }
        ]
      }
    };

    const deptSubjs = subjectsMap[deptId] || subjectsMap['dept_cse'];
    return deptSubjs[sem] || [
      { code: `${prefix}${sem}01`, name: `Theory Course ${sem}.1`, credits: 4 },
      { code: `${prefix}${sem}02`, name: `Applied Elective ${sem}.2`, credits: 3 }
    ];
  }, []);

  // Solve numerical start year of selected academic year
  const pastYearOffset = useMemo(() => {
    // pastAcademicYear is like "2024-2025" -> start year is 2024
    const startYear = parseInt(pastAcademicYear.split('-')[0], 10) || 2024;
    return startYear - 2025; // Relative to current 2025-2026
  }, [pastAcademicYear]);

  // Compute stats for all students in the selected department during a past semester
  const pastRosterData = useMemo(() => {
    const deptSections = allSections.filter(s => s.department_id === pastDeptId);
    const secIds = deptSections.map(s => s.id);
    const deptStudents = allStudents.filter(s => secIds.includes(s.section_id));

    if (deptStudents.length === 0) return [];

    return deptStudents.map((student, sIdx) => {
      const u = allUsers.find(user => user.id === student.user_id);
      const sec = allSections.find(s => s.id === student.section_id);

      // Determine student past semester
      // Each student in mockStudents is currently in semester 6 (Even) in 2025-2026.
      // odd sem of 2025-2026 would be 5
      // odd sem of 2024-2025 would be 3
      // even sem of 2024-2025 would be 4
      const calcSem = pastSemType === 'even'
        ? student.semester + (2 * pastYearOffset)
        : (student.semester - 1) + (2 * pastYearOffset);

      // If calculated semester is out of bounds (1-8), exclude them (was not enrolled or has graduated)
      if (calcSem < 1 || calcSem > 8) {
        return null;
      }

      // Filter to only match the selected specific semester
      if (calcSem !== pastSelectedSpecificSem) {
        return null;
      }

      const subjects = getPastSubjects(pastDeptId, calcSem);

      const studentSummaries = subjects.map((sub, subIdx) => {
        let pct = 85; 
        let cond = 42;
        let pAtt = 36;
        
        if (student.usn === '1NT21CS045' && calcSem === 5 && sub.code === 'CS502') {
          pct = 68.88;
          cond = 45;
          pAtt = 31;
        } else if (student.usn === '1NT21CS045' && calcSem === 5 && sub.code === 'CS501') {
          pct = 90.00;
          cond = 40;
          pAtt = 36;
        } else if (student.usn === '1NT21CS012' && calcSem === 5 && sub.code === 'CS501') {
          pct = 95.00;
          cond = 40;
          pAtt = 38;
        } else if (student.usn === '1NT21EC035' && sub.code === 'EC402' && calcSem === 4) {
          pct = 71.10;
          cond = 45;
          pAtt = 32;
        } else {
          // Stable deterministic pseudorandom data
          const nameLength = u?.name ? u.name.length : 12;
          const baseValue = (student.usn.charCodeAt(student.usn.length - 1) + subIdx * 17 + nameLength + calcSem * 13) % 25;
          const isFailing = (nameLength + subIdx + calcSem) % 5 === 0 && student.usn !== '1NT21CS012';
          pct = isFailing ? (67 + (baseValue % 6)) : (76 + baseValue);
          cond = 40 + (baseValue % 8);
          pAtt = Math.min(cond, Math.max(0, Math.round((pct / 100) * cond)));
          pct = cond > 0 ? parseFloat(((pAtt / cond) * 100).toFixed(2)) : 100;
        }

        return {
          id: `past_sum_${student.id}_${sub.code}`,
          subject_id: sub.code,
          subject_name: sub.name,
          subject_code: sub.code,
          credits: sub.credits,
          percentage: pct,
          classes_conducted: cond,
          classes_attended: pAtt
        };
      });

      const totalConducted = studentSummaries.reduce((sum, s) => sum + s.classes_conducted, 0);
      const totalAttended = studentSummaries.reduce((sum, s) => sum + s.classes_attended, 0);
      const avgPercentage = totalConducted > 0 ? parseFloat(((totalAttended / totalConducted) * 100).toFixed(2)) : 100;

      const shortageSubjects = studentSummaries.filter(s => s.percentage < 75);

      return {
        student,
        calculatedSem: calcSem,
        user: u,
        section: sec,
        summaries: studentSummaries,
        avgPercentage,
        shortageSubjects,
        hasShortage: shortageSubjects.length > 0
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [pastDeptId, pastSemType, pastSelectedSpecificSem, pastYearOffset, allStudents, allUsers, allSections, getPastSubjects]);

  // Complete attendance analysis of that department in that past semester
  const pastDeptSemesterAnalysis = useMemo(() => {
    if (pastRosterData.length === 0) {
      return {
        totalStudents: 0,
        averageAttendance: 100,
        shortageCount: 0,
        shortageRate: 0,
        totalConductedHours: 0,
        totalAttendedHours: 0,
        sectionBreakdown: [],
        subjectBreakdown: []
      };
    }

    const totalStudents = pastRosterData.length;
    let totalConductedHours = 0;
    let totalAttendedHours = 0;
    let shortageCount = 0;

    pastRosterData.forEach(m => {
      const cond = m.summaries.reduce((sum, s) => sum + s.classes_conducted, 0);
      const att = m.summaries.reduce((sum, s) => sum + s.classes_attended, 0);
      totalConductedHours += cond;
      totalAttendedHours += att;
      if (m.hasShortage || m.avgPercentage < 75) {
        shortageCount++;
      }
    });

    const averageAttendance = totalConductedHours > 0 
      ? Math.round((totalAttendedHours / totalConductedHours) * 100) 
      : 100;

    const shortageRate = totalStudents > 0 ? Math.round((shortageCount / totalStudents) * 100) : 0;

    // Section breakdown
    const deptSections = allSections.filter(s => s.department_id === pastDeptId);
    const sectionBreakdown = deptSections.map(sec => {
      const studentsInSec = pastRosterData.filter(m => m.student.section_id === sec.id);
      if (studentsInSec.length === 0) return { secName: sec.name, avg: 0, count: 0 };
      
      let secConducted = 0;
      let secAttended = 0;
      studentsInSec.forEach(m => {
        secConducted += m.summaries.reduce((sum, s) => sum + s.classes_conducted, 0);
        secAttended += m.summaries.reduce((sum, s) => sum + s.classes_attended, 0);
      });
      const avg = secConducted > 0 ? Math.round((secAttended / secConducted) * 100) : 100;
      return {
        secName: sec.name,
        avg,
        count: studentsInSec.length
      };
    }).filter(s => s.count > 0);

    // Subject breakdown
    const subjectMap: Record<string, { code: string, name: string, cond: number, att: number }> = {};
    pastRosterData.forEach(m => {
      m.summaries.forEach(sum => {
        if (!subjectMap[sum.subject_code]) {
          subjectMap[sum.subject_code] = { code: sum.subject_code, name: sum.subject_name, cond: 0, att: 0 };
        }
        subjectMap[sum.subject_code].cond += sum.classes_conducted;
        subjectMap[sum.subject_code].att += sum.classes_attended;
      });
    });

    const subjectBreakdown = Object.entries(subjectMap).map(([code, data]) => {
      const avg = data.cond > 0 ? Math.round((data.att / data.cond) * 100) : 100;
      return {
        id: code,
        code: data.code,
        name: data.name,
        avg,
        totalClasses: data.cond
      };
    }).sort((a, b) => b.avg - a.avg);

    return {
      totalStudents,
      averageAttendance,
      shortageCount,
      shortageRate,
      totalConductedHours,
      totalAttendedHours,
      sectionBreakdown,
      subjectBreakdown
    };
  }, [pastRosterData, allSections, pastDeptId]);

  // Group pastRosterData by Section, and sort alphabetically by student name
  const groupedPastRosterData = useMemo(() => {
    const groupsMap: Record<string, { sectionId: string; sectionName: string; students: typeof pastRosterData }> = {};

    pastRosterData.forEach((item) => {
      const secId = item.section?.id || 'unknown';
      const secName = item.section?.name || 'Unknown Section';

      if (!groupsMap[secId]) {
        groupsMap[secId] = {
          sectionId: secId,
          sectionName: secName,
          students: [],
        };
      }
      groupsMap[secId].students.push(item);
    });

    const groups = Object.values(groupsMap).map((group) => {
      const sortedStudents = [...group.students].sort((a, b) => {
        const nameA = (a.user?.name || '').trim().toLowerCase();
        const nameB = (b.user?.name || '').trim().toLowerCase();
        return nameA.localeCompare(nameB);
      });
      return {
        ...group,
        students: sortedStudents,
      };
    });

    groups.sort((a, b) => {
      return a.sectionName.localeCompare(b.sectionName);
    });

    return groups;
  }, [pastRosterData]);

  // Collect all students university-wide who fall below 75% average attendance
  // to power the "Low Attendance Alert Console"
  const lowAttendanceAlertPool = useMemo(() => {
    // Generate for all students
    return allStudents.map(student => {
      const u = allUsers.find(user => user.id === student.user_id);
      const sec = allSections.find(s => s.id === student.section_id);
      const dept = allDepartments.find(d => d.id === sec?.department_id);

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

      const totalConducted = summaries.reduce((acc, s) => acc + s.classes_conducted, 0);
      const totalAttended = summaries.reduce((acc, s) => acc + s.classes_attended, 0);
      const avgPercentage = totalConducted > 0 ? Math.round((totalAttended / totalConducted) * 10000) / 100 : 100;

      const lowSubjects = summaries.filter(s => s.percentage < 75).map(s => {
        const sub = allSubjects.find(x => x.id === s.subject_id);
        return {
          code: sub?.code || 'SUB',
          name: sub?.name || 'Subject',
          pct: s.percentage
        };
      });

      return {
        student,
        user: u,
        section: sec,
        department: dept,
        avgPercentage,
        lowSubjects,
        isAlertTriggered: avgPercentage < 75 || lowSubjects.length > 0
      };
    }).filter(p => p.isAlertTriggered);
  }, [allStudents, allUsers, allSections, allDepartments, allSessions, allAttendance, allTeachingAssignments, allSemesterOfferings, allDeptSubjects, allSubjects]);

  // CSV Exporter
  const handlePrincipalExportCSV = () => {
    const dept = allDepartments.find(d => d.id === selectedDeptId);
    const headers = ['Student Name', 'USN', 'Department', 'Semester', 'Section', 'Overall Attendance %', 'Status'];
    const rows = finalRosterList.map(m => [
      `"${m.user?.name || 'Unknown'}"`,
      m.student.usn,
      dept?.code || 'N/A',
      m.student.semester,
      m.section?.name || 'N/A',
      `${m.avgPercentage}%`,
      m.avgPercentage >= 75 ? 'ELIGIBLE' : 'SHORTAGE'
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Principal_Report_${dept?.code || 'Col'}_Sem${filterSem}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedAlertStudentMetric = useMemo(() => {
    if (!activeAlertDetailStudentId) return null;
    return lowAttendanceAlertPool.find(p => p.student.id === activeAlertDetailStudentId);
  }, [activeAlertDetailStudentId, lowAttendanceAlertPool]);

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
            Directorate of Academics & Compliance | NITK Surathkal College Administration
          </p>
        </div>

        {/* Master Alert Switch */}
        <div className="bg-[#2D362D] p-4 rounded-xl border border-white/5 shadow-inner flex items-center justify-between gap-4 w-full md:w-auto">
          <div className="text-left shrink-0">
            <div className="text-xs font-bold text-natural-clay">Compliance Alerts</div>
            <div className="text-[10px] text-natural-cream/60 mt-0.5">Toggle Low Attendance Warnings</div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEnableAlerts(!enableAlerts);
              setActiveAlertDetailStudentId(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              enableAlerts 
                ? 'bg-[#C97B63] text-white' 
                : 'bg-natural-forest text-natural-cream/80 border border-white/10'
            }`}
          >
            {enableAlerts ? 'Alerts: ACTIVE' : 'Alerts: OFF'}
          </button>
        </div>
      </div>

      {/* RENDER DYNAMIC COMPLIANCE ALERT CONSOLE */}
      {enableAlerts && lowAttendanceAlertPool.length > 0 && (
        <div className="bg-[#C97B63]/10 border border-[#C97B63]/25 p-5 rounded-2xl animate-fade-in flex flex-col lg:flex-row items-stretch justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2.5 text-[#C97B63] font-bold text-sm font-mono uppercase tracking-wide">
              <AlertTriangle className="h-5 w-5 text-[#C97B63] shrink-0" />
              Low Attendance Warnings Panel ({lowAttendanceAlertPool.length} Students At Risk)
            </div>
            <p className="text-xs text-[#C97B63] leading-relaxed max-w-2xl">
              The compliance database has caught the following students who currently fall below the required 75% semester attendance guidelines in their courses. Press on any student's name value below to query course breakdown ratios.
            </p>

            {/* Quick badges of flagged students */}
            <div className="flex flex-wrap gap-2 pt-1">
              {lowAttendanceAlertPool.slice(0, 5).map(alertStudent => (
                <button
                  key={alertStudent.student.id}
                  onClick={() => handleAlertStudentClick(alertStudent)}
                  title="Click to view and scroll directly to student in roster list"
                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition-all duration-200 cursor-pointer flex items-center gap-1 active:scale-95 ${
                    activeAlertDetailStudentId === alertStudent.student.id
                      ? 'bg-[#C97B63] text-white border-[#C97B63] shadow-md'
                      : 'bg-white border-[#C97B63]/20 text-[#C97B63] hover:bg-[#C97B63]/15'
                  }`}
                >
                  <span>{alertStudent.user?.name} ({alertStudent.avgPercentage}%)</span>
                  <span className="opacity-60 text-[8.5px]">→</span>
                </button>
              ))}
              {lowAttendanceAlertPool.length > 5 && (
                <span className="text-[10px] font-semibold text-[#C97B63] bg-[#C97B63]/15 px-2.5 py-1.5 rounded-lg font-mono">
                  + {lowAttendanceAlertPool.length - 5} others
                </span>
              )}
            </div>
          </div>

          {/* Quick Alert Details Panel */}
          {selectedAlertStudentMetric && (
            <div className="bg-white rounded-xl border border-[#C97B63]/30 p-4 w-full lg:w-96 shrink-0 text-xs shadow-sm leading-normal">
              <div className="flex items-center justify-between border-b border-natural-cream pb-2 mb-2">
                <span className="font-bold text-natural-dark uppercase tracking-wide">Shortage Breakdown</span>
                <span className="text-[10px] font-mono text-[#C97B63] font-bold">{selectedAlertStudentMetric.avgPercentage}% Average</span>
              </div>
              <div className="space-y-2 mt-2 text-natural-text">
                <div className="text-[11px] text-natural-muted">
                  <span className="font-semibold text-natural-dark">{selectedAlertStudentMetric.user?.name} ({selectedAlertStudentMetric.student.usn})</span> 
                  <br />Dept: {selectedAlertStudentMetric.department?.code} | Class Section: {selectedAlertStudentMetric.section?.name}
                </div>
                <div className="mt-2 text-[10px] font-bold text-natural-muted uppercase tracking-widest">Deficit Subjects list:</div>
                <div className="space-y-1 mt-1">
                  {selectedAlertStudentMetric.lowSubjects.map((sub, i) => (
                    <div key={i} className="flex items-center justify-between p-1.5 px-2.5 rounded bg-[#C97B63]/15 text-[#C97B63] font-semibold text-[10.5px]">
                      <span>{sub.code} - {sub.name}</span>
                      <span className="font-bold">{sub.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-natural-sand">
        <button
          onClick={() => setPTab('roster')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            pTab === 'roster' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          College Departments Roster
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
                  {allDepartments.map(dept => {
                    const isSelected = selectedDeptId === dept.id;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => {
                          setSelectedDeptId(dept.id);
                          setFilterSecId('all'); // reset section on department change
                        }}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all duration-150 cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-[#8AA682] text-white border-[#8AA682] shadow-sm font-bold'
                            : 'bg-white text-natural-muted border-natural-sand hover:text-natural-dark hover:bg-natural-clay/10'
                        }`}
                      >
                        <span className="opacity-70 font-mono text-[10px]">dep:</span>
                        <span className="font-mono uppercase">{dept.code}</span>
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
                  {availableSemesters.map(sem => (
                    <option key={sem} value={sem}>{sem}th Semester {sem === 6 ? '(Current)' : '(Previous)'}</option>
                  ))}
                </select>
              </div>

              {/* Section Select */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Section</label>
                <select
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                  value={filterSecId}
                  onChange={(e) => setFilterSecId(e.target.value)}
                >
                  <option value="all">All Sections</option>
                  {filteredSections.map(sec => (
                    <option key={sec.id} value={sec.id}>{sec.name}</option>
                  ))}
                </select>
              </div>

            </div>

            {/* CSV Spreadsheet Button */}
            <button
              onClick={handlePrincipalExportCSV}
              className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-900 text-white font-medium px-4 py-2.5 rounded-lg shadow-sm transition active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              Download Spreadsheet CSV
            </button>
          </div>

          {/* Complete Attendance Analysis Section */}
          <div className="bg-natural-clay/15 rounded-xl border border-[#8AA682]/20 p-5 mb-8 animate-fade-in relative">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-natural-sand pb-4 mb-5">
              <div>
                <div className="text-[10px] font-bold text-[#8AA682] uppercase tracking-widest font-mono">
                  Principal Executive Compliance Report
                </div>
                <h3 className="text-base font-serif font-bold text-natural-dark mt-1 flex items-center gap-2">
                  <Building className="h-4 w-4 text-[#8AA682]" />
                  Attendance Profile: {allDepartments.find(d => d.id === selectedDeptId)?.name || 'Department'} • Semester {filterSem}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono font-medium bg-white text-slate-600 border border-natural-sand px-3 py-1.5 rounded-lg shadow-sm">
                <span>Core Conformity Grade:</span>
                <span className={`font-bold ${deptSemesterAnalysis.averageAttendance >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {deptSemesterAnalysis.averageAttendance >= 75 ? 'EXCELLENT' : 'CRITICAL WARNING'}
                </span>
              </div>
            </div>

            {/* Stats Metrics Sub-grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              
              {/* Avg Attendance */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                <div className={`p-3 rounded-lg ${deptSemesterAnalysis.averageAttendance >= 75 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-850'}`}>
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Average Attendance</span>
                  <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                    {deptSemesterAnalysis.averageAttendance}%
                  </div>
                  <span className="text-[9px] text-natural-muted">Cohort Overall Progress</span>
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
                    {deptSemesterAnalysis.totalStudents} Students
                  </div>
                  <span className="text-[9px] text-natural-muted">Active Syllabus Intakes</span>
                </div>
              </div>

              {/* Critical Attendance Warning count */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                <div className={`p-3 rounded-lg ${deptSemesterAnalysis.shortageCount > 0 ? 'bg-rose-50 text-rose-800 animate-pulse' : 'bg-emerald-50 text-emerald-800'}`}>
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Shortage Alerts</span>
                  <div className={`text-xl font-bold font-mono mt-0.5 ${deptSemesterAnalysis.shortageCount > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                    {deptSemesterAnalysis.shortageCount} Flagged
                  </div>
                  <span className="text-[9px] text-natural-muted">
                    {deptSemesterAnalysis.shortageRate}% of Sem Cohort
                  </span>
                </div>
              </div>

              {/* Conducted class workload */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                <div className="p-3 rounded-lg bg-amber-50 text-amber-800">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Conducted Workload</span>
                  <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                    {deptSemesterAnalysis.totalConductedHours} hrs
                  </div>
                  <span className="text-[9px] text-natural-muted font-mono">
                    {deptSemesterAnalysis.totalAttendedHours} hrs attended
                  </span>
                </div>
              </div>

            </div>

            {/* Comparison panels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 leading-relaxed">
              
              {/* Section-wise rankings */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-natural-cream pb-2 mb-3">
                    <span className="text-[10.5px] uppercase font-bold text-natural-muted tracking-wider flex items-center gap-1.5">
                      <Sliders className="h-3.5 w-3.5 text-[#8AA682]" />
                      Section Performance Rankings
                    </span>
                    <span className="text-[9px] font-mono font-semibold text-natural-muted">Comparison</span>
                  </div>

                  <div className="space-y-3.5">
                    {deptSemesterAnalysis.sectionBreakdown.map((sec, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs font-medium">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8AA682]" />
                          <span className="text-slate-700 font-bold">{sec.secName}</span>
                          <span className="text-[10px] text-natural-muted font-normal">({sec.count} pupils)</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono">
                          <div className="w-28 bg-slate-100 rounded-full h-2 overflow-hidden hidden sm:block">
                            <div 
                              className={`h-full ${sec.avg >= 75 ? 'bg-[#8AA682]' : 'bg-rose-500'}`}
                              style={{ width: `${Math.min(100, sec.avg)}%` }}
                            />
                          </div>
                          <span className={`font-bold text-sm ${sec.avg >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>{sec.avg}%</span>
                        </div>
                      </div>
                    ))}
                    {deptSemesterAnalysis.sectionBreakdown.length === 0 && (
                      <p className="text-xs text-natural-muted italic text-center py-4">No active section data mapped.</p>
                    )}
                  </div>
                </div>

                <div className="text-[9.5px] text-natural-muted italic mt-4 border-t border-slate-100 pt-2 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  Conformity requirements mandate all sections maintain at least 75% average workload attendance.
                </div>
              </div>

              {/* Course attendance averages */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand">
                <div className="flex items-center justify-between border-b border-natural-cream pb-2 mb-3">
                  <span className="text-[10.5px] uppercase font-bold text-natural-muted tracking-wider flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-[#8AA682]" />
                    Subject Average Attendance Rates
                  </span>
                  <span className="text-[9px] font-mono font-medium text-[#c97b63]">Performance ranking</span>
                </div>

                <div className="space-y-2.5 max-h-[165px] overflow-y-auto pr-1">
                  {deptSemesterAnalysis.subjectBreakdown.map((sub, idx) => {
                    const isLow = sub.avg < 75;
                    return (
                      <div key={idx} className="flex items-center justify-between text-xs p-1.5 rounded-lg hover:bg-slate-50 transition-colors">
                        <div className="min-w-0 flex items-center gap-2">
                          <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded font-bold ${isLow ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                            {sub.code}
                          </span>
                          <span className="text-slate-700 font-semibold truncate block" title={sub.name}>{sub.name}</span>
                        </div>
                        <div className="shrink-0 font-mono font-bold flex items-center gap-2 pl-3">
                          <span className="text-[9px] text-slate-400 font-normal">({sub.totalClasses} classes)</span>
                          <span className={isLow ? 'text-rose-600 text-sm' : 'text-emerald-700 text-sm'}>{sub.avg}%</span>
                        </div>
                      </div>
                    );
                  })}
                  {deptSemesterAnalysis.subjectBreakdown.length === 0 && (
                    <p className="text-xs text-natural-muted italic text-center py-4">No course logs found.</p>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Roster list */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 pl-4">Student Details</th>
                  <th className="py-3 text-center">Class Section</th>
                  <th className="py-3 text-right">Avg Percentage</th>
                  <th className="py-3 text-right">Compliance Risk</th>
                  <th className="py-3 pr-4 text-center w-24">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {finalRosterList.map((met) => {
                  const totalConducted = met.summaries.reduce((acc, s) => acc + s.classes_conducted, 0);
                  const totalAttended = met.summaries.reduce((acc, s) => acc + s.classes_attended, 0);
                  const isExpanded = expandedStudentId === met.student.id;
                  return (
                    <React.Fragment key={met.student.id}>
                      <tr 
                        id={`student-row-${met.student.id}`}
                        onClick={() => setExpandedStudentId(isExpanded ? null : met.student.id)}
                        className={`transition-all duration-300 cursor-pointer ${
                          highlightedStudentId === met.student.id
                            ? 'bg-[#8AA682]/20 shadow-md ring-2 ring-[#8AA682] font-semibold'
                            : isExpanded
                            ? 'bg-slate-50/80'
                            : 'hover:bg-slate-50/50'
                        }`}
                      >
                        <td className="py-3.5 pl-4">
                          <div className="font-bold text-slate-700">{met.user?.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{met.student.usn}</div>
                        </td>
                        <td className="py-3.5 text-center font-bold text-slate-600">
                          {met.section?.name || 'N/A'}
                        </td>
                        <td className="py-3.5 text-right font-bold text-sm font-mono text-slate-800">
                          {met.avgPercentage}%
                        </td>
                        <td className="py-3.5 text-right">
                          {met.hasShortage ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[9px] uppercase tracking-wide">
                              Flagged shortage
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[9px] uppercase tracking-wide">
                              Verified Safe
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
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Enrolled Profile</span>
                                <div className="text-xs text-slate-700 font-medium space-y-1">
                                  <p>Academic Intake Year: <b className="text-slate-800 font-mono">{met.student.batch_year}</b></p>
                                  <p>Registration status: <b className="text-emerald-700">Active Syllabus Compliant</b></p>
                                </div>
                              </div>
                              <div className="text-left sm:text-right">
                                <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-1">Hours Logged</span>
                                <div className="text-xs text-slate-700 font-medium font-mono space-y-1">
                                  <p>Academic conducted hours: <b className="text-slate-800">{totalConducted} hrs</b></p>
                                  <p>Academic attended hours: <b className="text-emerald-700 font-bold">{totalAttended} hrs</b></p>
                                </div>
                              </div>
                            </div>

                            <div>
                              <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block mb-2">Detailed Enrolled Subjects List</span>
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
                                        <div className="text-[9px] font-mono opacity-85">{sub.code} • {sub.credits} credits</div>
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

                {finalRosterList.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400 italic">No college attendance records match filters currently.</td>
                  </tr>
                )}
              </tbody>
            </table>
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
                  {allDepartments.map(dept => {
                    const isSelected = pastDeptId === dept.id;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => {
                          setPastDeptId(dept.id);
                          setExpandedPastColId(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-[#8AA682] text-white border-[#8AA682] shadow-sm font-bold'
                            : 'bg-white text-natural-muted border-natural-sand hover:text-natural-dark hover:bg-natural-clay/10'
                        }`}
                      >
                        <span className="opacity-70 font-mono text-[10px]">dep:</span>
                        <span className="font-mono uppercase">{dept.code}</span>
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
                  onChange={(e) => {
                    setPastAcademicYear(e.target.value);
                    setExpandedPastColId(null);
                  }}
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
                        onClick={() => {
                          setPastSelectedSpecificSem(semNum);
                          setExpandedPastColId(null);
                        }}
                        className={`relative px-3 py-1 text-xs font-bold rounded-lg transition-all duration-200 cursor-pointer min-w-[34px] text-center ${
                          isSelected
                            ? 'bg-[#8AA682] text-white shadow-sm font-extrabold'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/55'
                        }`}
                      >
                        {semNum}
                        {isSelected && (
                          <motion.span
                            layoutId="activeSubSemMarker"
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

          {/* Past Complete Attendance Analysis Section */}
          <div className="bg-natural-clay/15 rounded-xl border border-[#8AA682]/20 p-5 mb-8 relative">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-natural-sand pb-4 mb-5">
              <div>
                <div className="text-[10px] font-bold text-[#8AA682] uppercase tracking-widest font-mono">
                  Principal Executive Compliance Report • Past Registry
                </div>
                <h3 className="text-base font-serif font-bold text-natural-dark mt-1 flex items-center gap-2">
                  <Building className="h-4 w-4 text-[#8AA682]" />
                  Attendance Profile: {allDepartments.find(d => d.id === pastDeptId)?.name || 'Department'} • AY {pastAcademicYear} • {getSemesterFriendlyLabel(pastSelectedSpecificSem)}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono font-medium bg-white text-slate-600 border border-natural-sand px-3 py-1.5 rounded-lg shadow-sm">
                <span>Verification Grade:</span>
                <span className={`font-bold ${pastDeptSemesterAnalysis.averageAttendance >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {pastDeptSemesterAnalysis.averageAttendance >= 75 ? 'ARCHIVED COMPLIANT' : 'ARCHIVED WARNING'}
                </span>
              </div>
            </div>

            {/* Stats Metrics Sub-grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              
              {/* Avg Attendance */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                <div className={`p-3 rounded-lg ${pastDeptSemesterAnalysis.averageAttendance >= 75 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-850'}`}>
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Average Attendance</span>
                  <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                    {pastDeptSemesterAnalysis.averageAttendance}%
                  </div>
                  <span className="text-[9px] text-natural-muted">Cohort Overall Progress</span>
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
                    {pastDeptSemesterAnalysis.totalStudents} Students
                  </div>
                  <span className="text-[9px] text-natural-muted">Active Syllabus Intakes</span>
                </div>
              </div>

              {/* Critical Attendance Warning count */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                <div className={`p-3 rounded-lg ${pastDeptSemesterAnalysis.shortageCount > 0 ? 'bg-rose-50 text-rose-850 animate-pulse' : 'bg-emerald-50 text-emerald-800'}`}>
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Shortage Alerts</span>
                  <div className={`text-xl font-bold font-mono mt-0.5 ${pastDeptSemesterAnalysis.shortageCount > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                    {pastDeptSemesterAnalysis.shortageCount} Flagged
                  </div>
                  <span className="text-[9px] text-natural-muted">
                    {pastDeptSemesterAnalysis.shortageRate}% of Sem Cohort
                  </span>
                </div>
              </div>

              {/* Exam Eligibility Rate */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand shadow-sm flex items-center gap-4">
                <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800">
                  <CheckCircle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-natural-muted tracking-wider block">Exam Eligibility</span>
                  <div className="text-xl font-bold font-mono text-slate-800 mt-0.5">
                    {pastDeptSemesterAnalysis.totalStudents > 0
                      ? Math.round(((pastDeptSemesterAnalysis.totalStudents - pastDeptSemesterAnalysis.shortageCount) / pastDeptSemesterAnalysis.totalStudents) * 100)
                      : 100}%
                  </div>
                  <span className="text-[9px] text-natural-muted">
                    {pastDeptSemesterAnalysis.totalStudents - pastDeptSemesterAnalysis.shortageCount} of {pastDeptSemesterAnalysis.totalStudents} cleared
                  </span>
                </div>
              </div>

            </div>

            {/* Comparison panels */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 leading-relaxed">
              
              {/* Section-wise rankings */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-natural-cream pb-2 mb-3">
                    <span className="text-[10.5px] uppercase font-bold text-natural-muted tracking-wider flex items-center gap-1.5">
                      <Sliders className="h-3.5 w-3.5 text-[#8AA682]" />
                      Section Performance Rankings
                    </span>
                    <span className="text-[9px] font-mono font-semibold text-natural-muted">Archived</span>
                  </div>

                  <div className="space-y-3.5">
                    {pastDeptSemesterAnalysis.sectionBreakdown.map((sec, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs font-medium">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8AA682]" />
                          <span className="text-slate-700 font-bold">{sec.secName}</span>
                          <span className="text-[10px] text-natural-muted font-normal">({sec.count} pupils)</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono">
                          <div className="w-28 bg-slate-100 rounded-full h-2 overflow-hidden hidden sm:block">
                            <div 
                              className={`h-full ${sec.avg >= 75 ? 'bg-[#8AA682]' : 'bg-rose-500'}`}
                              style={{ width: `${Math.min(100, sec.avg)}%` }}
                            />
                          </div>
                          <span className={`font-bold text-sm ${sec.avg >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>{sec.avg}%</span>
                        </div>
                      </div>
                    ))}
                    {pastDeptSemesterAnalysis.sectionBreakdown.length === 0 && (
                      <p className="text-xs text-natural-muted italic text-center py-4">No archive sections active.</p>
                    )}
                  </div>
                </div>

                <div className="text-[9.5px] text-natural-muted italic mt-4 border-t border-slate-100 pt-2 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  Conformity requirements mandate all sections maintain at least 75% average workload attendance.
                </div>
              </div>

              {/* Course attendance averages */}
              <div className="bg-white p-4 rounded-xl border border-natural-sand">
                <div className="flex items-center justify-between border-b border-natural-cream pb-2 mb-3">
                  <span className="text-[10.5px] uppercase font-bold text-natural-muted tracking-wider flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-[#8AA682]" />
                    Subject Average Attendance Rates
                  </span>
                  <span className="text-[9px] font-mono font-medium text-[#c97b63]">Performance ranking</span>
                </div>

                <div className="space-y-2.5 max-h-[165px] overflow-y-auto pr-1">
                  {pastDeptSemesterAnalysis.subjectBreakdown.map((sub, idx) => {
                    const isLow = sub.avg < 75;
                    return (
                      <div key={idx} className="flex items-center justify-between text-xs p-1.5 rounded-lg hover:bg-slate-50 transition-colors">
                        <div className="min-w-0 flex items-center gap-2">
                          <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded font-bold ${isLow ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                            {sub.code}
                          </span>
                          <span className="text-slate-700 font-semibold truncate block" title={sub.name}>{sub.name}</span>
                        </div>
                        <div className="shrink-0 font-mono font-bold flex items-center gap-2 pl-3">
                          <span className="text-[9px] text-slate-400 font-normal">({sub.totalClasses} classes)</span>
                          <span className={isLow ? 'text-rose-600 text-sm' : 'text-emerald-700 text-sm'}>{sub.avg}%</span>
                        </div>
                      </div>
                    );
                  })}
                  {pastDeptSemesterAnalysis.subjectBreakdown.length === 0 && (
                    <p className="text-xs text-natural-muted italic text-center py-4">No archive course logs found.</p>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Roster list */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 pl-4">Student Details</th>
                  <th className="py-3">Depart. code</th>
                  <th className="py-3 text-right">Final Attendance %</th>
                  <th className="py-3 text-right">Status</th>
                  <th className="py-3 pr-4 text-center w-24">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {groupedPastRosterData.map((group) => (
                  <React.Fragment key={group.sectionId}>
                    {/* Section Header Row */}
                    <tr className="bg-slate-50/70 border-y border-slate-100/80">
                      <td colSpan={5} className="py-2.5 pl-4 pr-4 font-bold uppercase tracking-wider bg-slate-50/50">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-sans font-extrabold text-xs text-slate-700">
                            <span className="w-2 h-2 rounded-full bg-[#8AA682] inline-block" />
                            Section {group.sectionName}
                          </span>
                          <span className="text-[10.5px] bg-[#8AA682]/10 text-[#8AA682] font-bold px-2 py-0.5 rounded-full font-sans tracking-wide normal-case">
                            {group.students.length} {group.students.length === 1 ? 'student' : 'students'} listed
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Section Students */}
                    {group.students.map((item) => {
                      const isExpanded = expandedPastColId === item.student.id;
                      const deptObj = allDepartments.find((d) => d.id === pastDeptId);
                      return (
                        <React.Fragment key={item.student.id}>
                          <tr
                            onClick={() => setExpandedPastColId(isExpanded ? null : item.student.id)}
                            className={`hover:bg-slate-50/50 transition cursor-pointer ${
                              item.hasShortage ? 'bg-rose-50/10' : ''
                            }`}
                          >
                            <td className="py-3.5 pl-4">
                              <div className="font-bold text-slate-700">
                                {item.user?.name || 'Loading Name...'}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{item.student.usn}</span>
                                <span className="text-slate-300">•</span>
                                <span className="font-semibold bg-slate-100 text-slate-600 px-1 py-0.5 rounded text-[8.5px] uppercase">
                                  {getSemesterFriendlyLabel(item.calculatedSem)}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 font-semibold text-slate-600">{deptObj?.code || 'CSE'}</td>
                            <td className="py-3.5 text-right font-bold font-mono text-sm leading-none">
                              <span className={item.hasShortage ? 'text-rose-600' : 'text-slate-800'}>
                                {item.avgPercentage}%
                              </span>
                            </td>
                            <td className="py-3.5 text-right">
                              <span
                                className={`px-2.5 py-0.5 rounded font-bold text-[9px] ${
                                  !item.hasShortage
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-100 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {!item.hasShortage ? 'ELIGIBLE' : 'SHORTAGE'}
                              </span>
                            </td>
                            <td className="py-3.5 text-center pr-4">
                              <button
                                type="button"
                                className="text-natural-muted hover:text-natural-dark transition p-1 inline-flex items-center gap-1.5"
                              >
                                <span className="text-[10px] uppercase font-bold tracking-wider">
                                  {isExpanded ? 'Hide' : 'View'}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-natural-clay/10 text-xs">
                              <td colSpan={5} className="p-4 pl-6 border-l-2 border-[#8AA682]">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {item.summaries.map((sub, sIdx) => {
                                    const isLow = sub.percentage < 75;
                                    return (
                                      <div
                                        key={sIdx}
                                        className="bg-white rounded-lg p-3 border border-natural-sand flex items-center justify-between"
                                      >
                                        <div>
                                          <span className="text-[9.5px] uppercase font-bold text-natural-muted tracking-wider block">
                                            Course Name & Code
                                          </span>
                                          <span className="text-natural-dark font-semibold">
                                            {sub.subject_name} ({sub.subject_code})
                                          </span>
                                        </div>
                                        <div className="text-right font-mono">
                                          <span
                                            className={`block font-bold text-sm ${
                                              isLow ? 'text-rose-600' : 'text-emerald-750'
                                            }`}
                                          >
                                            {sub.percentage}%
                                          </span>
                                          <span className="text-[10px] text-slate-500">
                                            {sub.classes_attended} / {sub.classes_conducted} classes
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                ))}

                {groupedPastRosterData.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 italic">
                      No college attendance records match filters currently.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
