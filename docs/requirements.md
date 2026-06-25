# Attendance Management System (AMS)

## Project Overview

The Attendance Management System (AMS) is a web-based application designed for engineering colleges to manage attendance records, academic offerings, teacher assignments, and attendance analytics.

The system supports five types of users:

1. Admin
2. Principal
3. Teacher
4. HOD (Teacher with additional privileges)
5. Student

The application must provide role-based access control and maintain attendance records across multiple academic years.

---

# User Roles

## Admin

Admin is responsible for managing the institution's master data.

### Permissions

### Department Management

* Create departments
* Update departments
* Delete departments

### Section Management

* Create sections for departments
* Configure section capacity
* Edit section capacity
* Students should be assigned to sections automatically based on available capacity

A section cannot become active until:
- At least one subject is assigned.
- At least one teacher is assigned.
- A valid class teacher is assigned.

### Subject Library Management

Admin maintains a centralized subject library for the entire institution.

Permissions:

* Create subjects
* Update subjects
* Delete subjects
* Define subject code
* Define subject credits
* Mark subjects as:

  * CORE
  * ELECTIVE

Examples:

* CS501 – Database Management Systems
* CS502 – Operating Systems
* EC501 – Digital Signal Processing
* ME501 – Thermodynamics

A subject existing in the library does not automatically belong to any department.

---

### Department Curriculum Management

Admin can configure semester-wise subject offerings for each department.

Features:

* Assign subjects to departments
* Assign subjects to semesters
* Configure department curriculum
* Define default semester offerings
* Manage department-specific subject mappings

Examples:

CSE – Semester 5

* DBMS (Core)
* Operating Systems (Core)
* Computer Networks (Core)
* Data Science (Elective)

ECE – Semester 5

* Digital Signal Processing (Core)
* Communication Systems (Core)
* Embedded Systems (Elective)

MECH – Semester 5

* Thermodynamics (Core)
* Machine Design (Core)
* Fluid Mechanics (Elective)

---

### Elective Subject Management

Admin defines all elective subjects in the subject library.

HOD can manage elective offerings for the current academic year and semester.

HOD Permissions:

* Activate electives for the department
* Deactivate electives for the department
* Configure elective availability for the current semester

HOD Restrictions:

* Cannot delete subjects from the subject library
* Cannot permanently remove subjects from the system

Example:

Subject Library:

* Data Science
* Cyber Security
* Networking

CSE Semester 5 (Current Academic Year)

Active Electives:

* Data Science
* Cyber Security

Inactive Electives:

* Networking

Students will only see electives that are active for their department and semester.


### User Management

* Create teachers
* Remove teachers
* Create students
* Remove students
* Create principals
* Remove principals
* Create additional admins
* Remove admins

### HOD Assignment

* Assign a teacher as HOD
* Remove HOD designation

### Class Teacher Management

Every section must have exactly one assigned Class Teacher.

Responsibilities:
- Monitor attendance of all students in the section
- View section-wise attendance reports
- View shortage students
- Access attendance history of students in the section

Constraints:

- Every section must have one and only one active class teacher.
- A teacher can be class teacher for at most one section at a time.
- The class teacher must be one of the teachers assigned to teach that section.
- A teacher cannot be assigned as class teacher to a section unless they have at least one teaching assignment in that section.
- Class teacher assignment can be changed by the HOD or Admin.

Admin/HOD Permissions:

* Assign a class teacher to a section
* Change class teacher assignment
* Remove class teacher assignment



### Restrictions

Admin must NOT be able to:

* View attendance records
* View attendance analytics
* View student attendance sheets

---

## Teacher

Teacher is responsible for conducting classes and recording attendance.
### Teacher Information

Each teacher record shall contain:

- Teacher ID (UUID)
- Employee ID (Unique)
- Full Name
- Email
- Department
- is_hod
- Active Status

Constraints:

- Employee ID must be unique.
- Email must be unique.


### Permissions

### Assigned Courses

Teacher can:

* View assigned subjects
* View assigned sections

### Session Management

Teacher can:

* Create class sessions
* Edit class sessions
* View class sessions

Each session should contain:

* Subject
* Section
* Date
* Start time
* End time
* Topic (optional)

### Attendance Management

Teacher can:

* Mark attendance
* Edit attendance
* Bulk edit attendance
* Save attendance changes

### Attendance Editing Policy

Current Academic Year:

- Teachers may edit attendance records of their own sessions.
- Attendance modifications must be logged in Attendance Audit.

Previous Academic Years:

- Attendance records are read-only.
- No user may modify historical attendance data.

### Historical Session Editing

Teacher can:

* Edit attendance of any session belonging to the current academic year

### Previous Academic Years

Teacher can:

* View attendance summaries
* View final attendance sheets

Teacher cannot:

* Modify attendance records belonging to previous academic years

---

## HOD

HOD is a teacher with additional departmental privileges.

### Permissions

### Department Analytics

HOD can:

* View department attendance statistics
* View attendance percentages
* View attendance trends

### Student Monitoring

HOD can:

* View all students in department
* View shortage students only
* Toggle between:

  * All Students
  * Shortage Students

### Teacher Assignment

HOD can:

* Assign teachers to subjects
* Assign teachers to sections
* Modify teaching assignments

### Elective Activation

Admin defines elective subjects in the subject library.

HOD can:

* Activate electives for the current academic year
* Deactivate electives for the current academic year

HOD cannot:

* Delete subjects from the subject library

### Historical Data

HOD can:

* View previous academic years' summaries
* View previous semesters' summaries
* View department-level historical attendance reports

### Restrictions

HOD cannot:

* Edit attendance records of other teachers
* Modify historical attendance records

---

## Principal

The Principal has institution-wide read-only access to attendance data and academic attendance analytics across all departments.

The Principal cannot create, edit, delete, or modify any attendance or academic records.

---

### Permissions

### Institution-Wide Attendance Analytics

The Principal can:

* View attendance statistics for all departments
* View attendance statistics for all sections
* View attendance statistics for all semesters
* View attendance trends across the institution
* View attendance shortage reports
* View attendance percentages of individual students
* View subject-wise attendance reports

---

### Department Attendance Monitoring

The Principal can browse attendance information using the following hierarchy:

Academic Year
→ Department
→ Semester
→ Section
→ Student

The Principal can:

* View all students within a department
* View attendance percentage of every student
* View section-wise attendance reports
* View semester-wise attendance reports
* View department-wise attendance reports

---

### Student Attendance Monitoring

The Principal can:

* Search students by name
* Search students by USN
* Search students by department
* Search students by semester
* Search students by section

For each student, the Principal can view:

* Overall attendance percentage
* Subject-wise attendance percentage
* Attendance shortage status
* Semester attendance summaries
* Academic year attendance summaries

---

### Attendance Shortage Monitoring

The Principal can monitor attendance shortage across the institution.

Features:

* View all shortage students
* Filter shortage students by department
* Filter shortage students by semester
* Filter shortage students by section
* Filter shortage students by academic year

The dashboard shall provide:

* Total shortage students
* Department-wise shortage count
* Section-wise shortage count
* Semester-wise shortage count

---

### Attendance Alert System

The Principal dashboard shall contain a configurable alert switch.

#### Alert Enabled

When enabled:

* Students below the attendance threshold shall be highlighted
* Shortage notifications shall be displayed
* Quick access to shortage student details shall be provided

#### Alert Disabled

When disabled:

* No shortage notifications shall be shown
* Attendance data remains accessible normally

---

### Historical Attendance Access

The Principal can access attendance summaries from both current and previous academic years.

Supported Academic Years:

* Current Academic Year
* Previous Academic Years

Examples:

* 2024–25
* 2025–26
* 2026–27

---

### Historical Reports

The Principal can:

* View Odd Semester attendance summaries
* View Even Semester attendance summaries
* View Department-wise attendance summaries
* View Section-wise attendance summaries
* View Student-wise attendance summaries
* View Subject-wise attendance summaries
* Compare attendance statistics across academic years

Examples:

2024–25
→ CSE
→ Semester 5
→ Section A
→ Student Summary

2025–26
→ ECE
→ Semester 3
→ Section B
→ Department Summary

---

### Historical Attendance Data Restrictions

For previous academic years, the Principal can access only finalized attendance summaries and reports.

The Principal can view:

* Final attendance sheets
* Attendance percentages
* Attendance shortage status
* Department summaries
* Section summaries
* Semester summaries
* Student summaries

The Principal cannot view or modify individual session-level attendance records from previous academic years.

---

### Restrictions

The Principal cannot:

* Create attendance sessions
* Modify attendance records
* Delete attendance records
* Assign teachers
* Assign class teachers
* Activate or deactivate electives
* Create departments
* Create subjects
* Manage users
* Modify historical attendance data

All Principal access is strictly read-only.



## Student

Student can access only their own attendance information.

### Permissions

### Attendance Dashboard

Student can:

* View overall attendance percentage
* View subject-wise attendance percentage
* View attendance history
* View current semester attendance.
* View previous semester summaries.
* View previous academic year summaries.


### Historical Records

Student can:

* View previous semester summaries
* View previous academic year summaries

### Restrictions

Student cannot:

* Edit attendance
* View other students' data
* Access administrative features
* view session-wise records from previous academic years.
---
# Student Information

Each student record shall contain:

- Student ID (UUID)
- USN (Unique)
- Full Name
- Email
- Department
- Section
- Current Semester
- Admission Year
- Academic Year
- Active Status

Constraints:

- USN must be unique.
- Email must be unique.
- A student belongs to exactly one department.
- A student belongs to exactly one section at a time.

# USN Generation

Each student shall be assigned a unique USN.

Format:

INT[AdmissionYear][DepartmentCode][SerialNumber]

Examples:

INT24CSE001
INT24CSE002
INT25ME001

Rules:

- Students are alphabetically sorted within a department and admission batch.
- Serial numbers are assigned according to alphabetical order.
- USNs are generated during student import or creation.
- Once generated, a USN remains permanent.
- Existing USNs shall never be renumbered.
- Only Admin may manually modify a USN.

# Academic Structure

## Department

### Department Attributes:

- Department Name
- Department Code (Unique)

Examples:

Computer Science and Engineering → CSE
Electronics and Communication Engineering → ECE
Mechanical Engineering → ME
Civil Engineering → CE

---

## Section

Each department contains multiple sections.

Examples:

* Section A
* Section B
* Section C

Properties:

- Department
- Semester
- Section Name
- Capacity
- Class Teacher

Constraints:

- Every section must have exactly one class teacher.
- A teacher can be class teacher for at most one section.
- Class teacher must be assigned to teach at least one subject in that section.

### Section allocation rules:
Students are automatically assigned to sections based on section capacity.

Example:

CSE Semester 5
Section A Capacity = 60
Section B Capacity = 60

Students are assigned sequentially until capacity is reached..

---

## Subject Types
Each subject contains:

- Subject Code (Unique)
- Subject Name
- Credits
- Subject Type

Subject Types:

- CORE
- ELECTIVE

### Core Subject

Mandatory subject for all students.

Examples:

* DBMS
* Operating Systems
* Computer Networks

### Elective Subject

Optional subject activated by HOD.

Examples:

* Data Science
* Cyber Security
* Networking

---

# Academic Year Management

The system must support multiple academic years.

Examples:

* 2024-25
* 2025-26
* 2026-27

Only one academic year can be marked as current.

---

# Attendance Rules

## Session Creation

Attendance can only be marked through a class session.

A class session contains:

* Subject
* Section
* Date
* Start Time
* End Time
* Topic

---

## Semester Promotion

At the start of a new academic year:

- Students may be promoted to the next semester.
- Historical attendance data shall remain linked to the semester in which it was recorded.
- Attendance summaries shall remain immutable after finalization.

## Attendance Status

Supported statuses:

* PRESENT
* ABSENT

---

## Semester Promotion

At the start of a new academic year:

- Students may be promoted to the next semester.
- Historical attendance data shall remain linked to the semester in which it was recorded.
- Attendance summaries shall remain immutable after finalization.

## Attendance Constraints

The system must prevent duplicate attendance entries.

Constraint:

One student can have only one attendance record per session.

---

# Attendance Audit

Every attendance modification must be logged.

Audit information:

* Attendance Record
* Previous Status
* New Status
* Modified By
* Modified At

---

# Attendance Summary

At the end of a semester the system generates attendance summaries.

Summary contains:

- Student Name
- USN
- Subject
- Academic Year
- Semester
- Classes Conducted
- Classes Attended
- Attendance Percentage
- Status

Status values:

* ELIGIBLE
* SHORTAGE

---

# Attendance Shortage Rule

Default shortage threshold:

75%

Students below threshold are considered shortage students.

Threshold should be configurable in future versions.

---

# Security Requirements

## Authentication

Use:

* JWT Authentication
* Password Hashing (bcrypt)

---

## Authorization

Role-based access control is mandatory.

Roles:

* ADMIN
* PRINCIPAL
* TEACHER
* STUDENT

Teacher records contain:

is_hod = true | false

HOD permissions are granted based on this flag.

---

# Technology Stack

Frontend:

* React
* TypeScript
* Tailwind CSS

Backend:

* Node.js
* Express

Database:

* PostgreSQL

ORM:

* Prisma

Authentication:

* JWT
* bcrypt

Deployment:

* Vercel (Frontend)
* Render/Railway (Backend)
* PostgreSQL Cloud Database

---

# Future Enhancements

* QR Attendance
* Face Recognition Attendance
* Email Notifications
* SMS Notifications
* Attendance Prediction Analytics
* Mobile Application
