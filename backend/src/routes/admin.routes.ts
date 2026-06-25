import { Router } from "express";

import * as academicYearController from "../controllers/academic-year.controller";
import * as adminController from "../controllers/admin.controller";
import * as departmentSubjectController from "../controllers/department-subject.controller";
import * as sectionController from "../controllers/section.controller";
import * as semesterOfferingController from "../controllers/semester-offering.controller";
import * as teachingAssignmentController from "../controllers/teaching-assignment.controller";
import * as studentController from "../controllers/student.controller";
import * as subjectController from "../controllers/subject.controller";
import * as teacherController from "../controllers/teacher.controller";
import * as classSessionController from "../controllers/class-session.controller";
import * as attendanceController from "../controllers/attendance.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate, authorizeRoles("ADMIN"));

router.post("/departments", adminController.createDepartment);
router.get("/departments", adminController.getDepartments);
router.get("/departments/:id", adminController.getDepartmentById);
router.put("/departments/:id", adminController.updateDepartment);
router.delete("/departments/:id", adminController.deleteDepartment);

router.post("/academic-years", academicYearController.createAcademicYear);
router.get("/academic-years", academicYearController.getAcademicYears);
router.get("/academic-years/:id", academicYearController.getAcademicYearById);
router.put("/academic-years/:id", academicYearController.updateAcademicYear);

router.post("/subjects", subjectController.createSubject);
router.get("/subjects", subjectController.getSubjects);
router.get("/subjects/:id", subjectController.getSubjectById);
router.put("/subjects/:id", subjectController.updateSubject);
router.delete("/subjects/:id", subjectController.deleteSubject);

router.post("/department-subjects", departmentSubjectController.createDepartmentSubject);
router.get("/department-subjects", departmentSubjectController.getDepartmentSubjects);
router.get("/department-subjects/:id", departmentSubjectController.getDepartmentSubjectById);
router.delete("/department-subjects/:id", departmentSubjectController.deleteDepartmentSubject);

router.post("/teachers", teacherController.createTeacher);
router.get("/teachers", teacherController.getTeachers);
router.get("/teachers/:id", teacherController.getTeacherById);
router.put("/teachers/:id", teacherController.updateTeacher);
router.delete("/teachers/:id", teacherController.deleteTeacher);

router.post("/sections", sectionController.createSection);
router.get("/sections", sectionController.getSections);
router.get("/sections/:id", sectionController.getSectionById);
router.put("/sections/:id", sectionController.updateSection);
router.delete("/sections/:id", sectionController.deleteSection);

router.post("/students", studentController.createStudent);
router.get("/students", studentController.getStudents);
router.get("/students/:id", studentController.getStudentById);
router.put("/students/:id", studentController.updateStudent);
router.delete("/students/:id", studentController.deleteStudent);

router.post("/semester-offerings", semesterOfferingController.createSemesterOffering);
router.get("/semester-offerings", semesterOfferingController.getSemesterOfferings);
router.get("/semester-offerings/:id", semesterOfferingController.getSemesterOfferingById);
router.put("/semester-offerings/:id", semesterOfferingController.updateSemesterOffering);
router.delete("/semester-offerings/:id", semesterOfferingController.deleteSemesterOffering);

router.post("/teaching-assignments", teachingAssignmentController.createTeachingAssignment);
router.get("/teaching-assignments", teachingAssignmentController.getTeachingAssignments);
router.get("/teaching-assignments/:id", teachingAssignmentController.getTeachingAssignmentById);
router.delete("/teaching-assignments/:id", teachingAssignmentController.deleteTeachingAssignment);

router.get("/class-sessions", classSessionController.getClassSessions);
router.get("/class-sessions/:id", classSessionController.getClassSessionById);

router.get("/attendance/session/:sessionId", attendanceController.getAttendanceForSession);
router.get("/attendance/:id", attendanceController.getAttendanceById);

export default router;
