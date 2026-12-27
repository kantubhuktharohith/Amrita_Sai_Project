/**
 * Central re-export ("barrel") file for database store helpers.
 *
 * Routes import from here so individual domain store files under `./db/`
 * can be reorganized without updating every route file.
 */

// Courses (video courses & metadata)
export {
  getCoursesFromDB,
  addCourseToDB,
  deleteCourseFromDB,
} from "./db/coursesStore.js";

// Career roadmaps
export {
  getRoadmapsFromDB,
  addRoadmapToDB,
  updateRoadmapInDB,
  deleteRoadmapFromDB,
} from "./db/roadmapsStore.js";

// Digital library resources & student perks
export {
  getLibraryItemsFromDB,
  addLibraryItemToDB,
  deleteLibraryItemFromDB,
  getStudentPerksFromDB,
  addStudentPerkToDB,
  deleteStudentPerkFromDB,
} from "./db/libraryStore.js";

// Allowed student roster & login checks
export {
  getStudentsFromDB,
  addStudentToDB,
  isStudentAllowedToLogin,
  deleteStudentFromDB,
  bulkAddStudentsToDB,
} from "./db/studentsStore.js";
