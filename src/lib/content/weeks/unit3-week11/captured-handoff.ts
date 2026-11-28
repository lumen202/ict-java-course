// unit3-week11 · Lessons 6 and 7 — what a real app answered to every json-check task, captured from a real Spring Boot 4.1.1
// build on MySQL 8.0 (headless Chrome, 2026-11-21) by the rig script mkhandoff.mts, from the stages in login-snippets.ts.
//
// EXH: the finished stage's answer (the task's `example`). PREVH: the answer of the stage the student ARRIVES with (the task's
// `previousStage`). TRAPH: for the tasks that have no previousStage (the arriving app passes them by design), the answers of a lesson trap,
// which the checks must reject. WRONGH: the answers of the wrong versions of the change method (no @Valid, the new word never saved, a broader rule above the password rule, the old-word check deleted) and the small file of target read as the jar. The numbers in the search answers
// are what VS Code's search shows for the stage's files; the jar facts are what the real jar holds. Never shown to students.

export const EXH = {
  r6RoundTrip: "{\"signed_in_as_checkchange\":true,\"word_is_known\":true,\"wrong_old_status\":403,\"wrong_old_sentence\":\"Old password is wrong\",\"refusal_keys\":\"timestamp,status,error,message,path\",\"short_new_word_status\":400,\"empty_body_status\":400,\"short_new_word_with_right_old_status\":400,\"change_status\":204,\"old_word_stops_working\":true,\"new_word_works\":true,\"session_stays_signed_in\":true,\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"word_put_back\":true,\"check_practice_1_works_again\":true}",
  r6Valid: "{\"valid\":2,\"pattern\":2,\"not_null\":1}",
  r6Timeout: "{\"timeout_lines\":1,\"one_minute_lines\":0}",
  r6Audit: "{\"print_lines\":0,\"whole_account_answers\":0,\"hash_in_pages\":0,\"hash_files\":3}",
  r6ChangePage: "{\"signed_in_as_checkchange\":true,\"on_page\":true,\"page_answered\":true,\"nothing_left_behind\":true,\"boxes_hide_the_letters\":true,\"wrong_old_on_page\":\"Sorry: Old password is wrong\",\"short_new_on_page\":\"Sorry: new_password must be 8 to 72 keyboard characters (no accents)\",\"shows_the_apps_sentences\":true,\"bar_has_sign_out\":true,\"bar_links_to_change_page\":true}",
  r6SignOutPages: "{\"pages_checked\":7,\"change_page_exists\":true,\"pages_without_the_bar\":\"none\",\"bar_signs_out\":true,\"bar_links_to_change_page\":true,\"change_script_uses_the_helper\":true,\"change_script_never_stores_a_word\":true}",
  r7Jar: "{\"jar_file\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"main_class\":\"org.springframework.boot.loader.launch.JarLauncher\",\"html_pages\":8,\"datasource_lines_inside\":3}",
  r7Site: "{\"reached_the_app\":true,\"info_status\":200,\"menu_status\":200,\"menu_is_a_list\":true,\"wall_status\":401,\"wall_sentence\":\"Sign in first\",\"wall_keys\":\"timestamp,status,error,message,path\",\"login_page_status\":200,\"login_page_has_the_form\":true,\"staff_page_status\":200}",
  r7Settings: "{\"datasource_lines_inside\":0,\"session_line_inside\":1,\"datasource_lines_outside\":3}",
  r7Database: "{\"reached_the_app\":true,\"menu_status\":200,\"menu_has_rows\":true,\"staff_table_answers\":true,\"info_status\":200,\"no_database_error\":true}",
};

export const PREVH = {
  r6RoundTrip: "{\"signed_in_as_checkchange\":true,\"word_is_known\":true,\"wrong_old_status\":404,\"wrong_old_sentence\":\"No static resource api/me/password.\",\"refusal_keys\":\"timestamp,status,error,message,path\",\"short_new_word_status\":404,\"empty_body_status\":404,\"short_new_word_with_right_old_status\":404,\"change_status\":404,\"old_word_stops_working\":false,\"new_word_works\":true,\"session_stays_signed_in\":true,\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"word_put_back\":true,\"check_practice_1_works_again\":true}",
  r6Valid: "{\"valid\":1,\"pattern\":0,\"not_null\":0}",
  r6Timeout: "{\"timeout_lines\":0,\"one_minute_lines\":0}",
  r6ChangePage: "{\"signed_in_as_checkchange\":true,\"on_page\":false,\"say\":\"Run this line on localhost:8080/change-password.html\"}",
  r6SignOutPages: "{\"pages_checked\":7,\"change_page_exists\":false,\"pages_without_the_bar\":\"change-password\",\"bar_signs_out\":true,\"bar_links_to_change_page\":false,\"change_script_uses_the_helper\":false,\"change_script_never_stores_a_word\":false}",
  r7Jar: "{\"jar_file\":\"\",\"main_class\":\"\",\"html_pages\":8,\"datasource_lines_inside\":3}",
  r7Settings: "{\"datasource_lines_inside\":3,\"session_line_inside\":1,\"datasource_lines_outside\":0}",
};

/** The stage each PREVH answer came from: the stage the student ARRIVES at the part with. */
export const PREV_STAGE_H: Record<string, string> = {
  r6RoundTrip: "L5P2",
  r6Valid: "L5P2",
  r6Timeout: "L5P2",
  r6ChangePage: "L6",
  r6SignOutPages: "L6",
  r7Jar: "L6P2",
  r7Settings: "L7",
};

/** Tasks with no previous-stage answer: the arriving app answers the same by design. The traps are the lesson's own wrong versions. */
export const TRAPH: Record<string, { trap: string; answer: string }[]> = {
  r6Audit: [
    { trap: "L6C", answer: "{\"print_lines\":1,\"whole_account_answers\":0,\"hash_in_pages\":0,\"hash_files\":3}" },
    { trap: "L2B", answer: "{\"print_lines\":0,\"whole_account_answers\":2,\"hash_in_pages\":0,\"hash_files\":3}" },
  ],
  r7Site: [
    { trap: "the jar did not start", answer: "{\"reached_the_app\":false,\"say\":\"The app did not answer this line. Is it running, and are you on a page of localhost:8080?\"}" },
  ],
  r7Database: [
    { trap: "started from a folder without application.properties", answer: "{\"reached_the_app\":false,\"say\":\"The app did not answer this line. Is it running, and are you on a page of localhost:8080?\"}" },
  ],
};

export const WRONGH = {
  noValid: "{\"signed_in_as_checkchange\":true,\"word_is_known\":true,\"wrong_old_status\":403,\"wrong_old_sentence\":\"Old password is wrong\",\"refusal_keys\":\"timestamp,status,error,message,path\",\"short_new_word_status\":403,\"empty_body_status\":403,\"short_new_word_with_right_old_status\":204,\"change_status\":204,\"old_word_stops_working\":true,\"new_word_works\":true,\"session_stays_signed_in\":true,\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"word_put_back\":true,\"check_practice_1_works_again\":true}",
  oldWordStillWorks: "{\"signed_in_as_checkchange\":true,\"word_is_known\":true,\"wrong_old_status\":403,\"wrong_old_sentence\":\"Old password is wrong\",\"refusal_keys\":\"timestamp,status,error,message,path\",\"short_new_word_status\":400,\"empty_body_status\":400,\"short_new_word_with_right_old_status\":400,\"change_status\":204,\"old_word_stops_working\":false,\"new_word_works\":false,\"session_stays_signed_in\":true,\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"word_put_back\":false,\"check_practice_1_works_again\":true}",
  broaderMeRule: "{\"signed_in_as_checkchange\":true,\"word_is_known\":true,\"wrong_old_status\":403,\"wrong_old_sentence\":\"Old password is wrong\",\"refusal_keys\":\"timestamp,status,error,message,path\",\"short_new_word_status\":400,\"empty_body_status\":400,\"short_new_word_with_right_old_status\":400,\"change_status\":204,\"old_word_stops_working\":true,\"new_word_works\":true,\"session_stays_signed_in\":true,\"signed_out_status\":401,\"signed_out_sentence\":\"Not signed in\",\"word_put_back\":true,\"check_practice_1_works_again\":true}",
  oldWordCheckGone: "{\"signed_in_as_checkchange\":true,\"word_is_known\":true,\"wrong_old_status\":204,\"wrong_old_sentence\":null,\"refusal_keys\":\"not an object\",\"short_new_word_status\":400,\"empty_body_status\":400,\"short_new_word_with_right_old_status\":400,\"change_status\":204,\"old_word_stops_working\":true,\"new_word_works\":true,\"session_stays_signed_in\":true,\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"word_put_back\":true,\"check_practice_1_works_again\":true}",
  pageNoValid: "{\"signed_in_as_checkchange\":true,\"on_page\":true,\"page_answered\":true,\"nothing_left_behind\":true,\"boxes_hide_the_letters\":true,\"wrong_old_on_page\":\"Sorry: Old password is wrong\",\"short_new_on_page\":\"Sorry: Old password is wrong\",\"shows_the_apps_sentences\":false,\"bar_has_sign_out\":true,\"bar_links_to_change_page\":true}",
  pageOldWordCheckGone: "{\"signed_in_as_checkchange\":true,\"on_page\":true,\"page_answered\":true,\"nothing_left_behind\":false,\"say\":\"The app accepted a wrong old word. The sign-in word of checkchange is now check-practice-2: sign in as checkchange with it, change it back to check-practice-1 on this page, and put the old-word check back in changePassword.\"}",
  jarOriginal: "{\"jar_file\":\"canteen-web-0.0.1-SNAPSHOT.jar.original\",\"main_class\":\"\",\"html_pages\":8,\"datasource_lines_inside\":3}",
};

// ---- Lessons 8 to 10 (generated by rig mkhandoff2.mts) ----
// What a real app answered to every json-check task of Lessons 8 to 10 (Spring Boot 4.1.1, MySQL 8.0, headless Chrome, 2026-11-21), from the stages and handoff
// folders written from the constants in login-snippets.ts. Same meaning as above: EXH2 = finished stage, PREVH2 = the stage the student ARRIVES with, TRAPH2 =
// the lesson's own wrong versions for tasks the arriving stage passes by design, WRONGH2 = the wrong versions judged by the content's own checks.
// Rig-only differences (not in the content): the handoff copy ran on port 18452 and the MySQL URL used port 13841; the port in the "already in use" line was
// replaced by 8081 and the user/host part of the "Access denied" line left out, as a student is told to write them.

export const EXH2 = {
  r8Counts: "{\"tables\":5,\"staff_rows\":1,\"snack_rows\":3,\"starter_hash_length\":60}",
  r8Data: "{\"reached_the_app\":true,\"menu_status\":200,\"menu_is_the_starter_snacks\":true,\"class_snack_not_here\":true,\"info_status\":200,\"special_table_answers\":true,\"orders_status\":200,\"sales_status\":200,\"staff_table_answers\":true,\"no_database_error\":true}",
  r8Word: "{\"signed_in_as_owner\":true,\"role_is_manager\":true,\"this_is_the_handoff_copy\":true,\"starter_word_status\":401,\"starter_word_refused\":true,\"say\":\"The setup word is refused.\"}",
  r8Folder: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":1,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  r9Readme: "{\"readme_steps\":7,\"terminal_lines\":1,\"java_jar_lines\":1,\"port\":8081}",
  r9Cookies: "{\"cookie_names\":\"CANTEEN_HANDOFF,JSESSIONID\",\"jsessionid_size\":42}",
  r9Class: "{\"reached_the_app\":true,\"signed_in\":true,\"signed_in_as\":\"owner\",\"this_is_the_class_copy\":true,\"this_is_the_handoff_copy\":false}",
  r9Trouble: "{\"reached_the_app\":true,\"menu_status\":500,\"info_status\":500,\"sign_in_status\":500,\"menu_sentence\":\"Failed to obtain JDBC Connection\",\"every_request_failed_on_the_database\":true,\"asked_only_the_menu\":true,\"say\":\"The menu answered 500, so the line stopped there: one failed request is the answer.\"}",
  r9Messages: "{\"port_in_use_says\":\"Web server failed to start. Port 8081 was already in use.\",\"wrong_settings_say\":\"Access denied for user\",\"jar_missing_says\":\"Unable to access jarfile canteen-web-0.0.1-SNAPSHOT.jar\",\"settings_missing_says\":\"Failed to configure a DataSource:\"}",
  r10Handin: "{\"signed_in\":true,\"signed_in_as\":\"maria\",\"role\":\"cashier\",\"not_the_starter_account\":true,\"staff_snacks_status\":200,\"manager_only_status\":403,\"manager_only_sentence\":\"Only a manager can do this\",\"manager_only_keys\":\"timestamp,status,error,message,path\",\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"signed_out_keys\":\"timestamp,status,error,message,path\",\"this_is_the_handed_over_copy\":true}",
  r10Folder: "{\"folder_files\":4,\"placeholder_lines\":2,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  r10Data: "{\"reached_the_app\":true,\"menu_status\":200,\"menu_is_the_starter_snacks\":true,\"class_snack_not_here\":true,\"info_status\":200,\"special_table_answers\":true,\"orders_status\":200,\"sales_status\":200,\"staff_table_answers\":true,\"no_database_error\":true}",
  r10Counts: "{\"print_lines\":0,\"wall_reads_servlet_path\":1,\"wall_reads_raw_address\":0,\"hash_in_pages\":0,\"datasource_lines_in_src\":0}",
  r10Stranger: "{\"reached_the_app\":true,\"every_answer_as_expected\":true,\"first_surprise\":\"none\",\"refusals_have_the_five_keys\":true,\"wall_sentence_is_sign_in_first\":true,\"me_sentence_is_not_signed_in\":true,\"nothing_left_behind\":true}",
  r10Manager: "{\"signed_in_as_a_manager\":true,\"me_keys\":\"username,role\",\"every_account_has_only_name_and_role\":true,\"no_hash_in_any_answer\":true,\"summary_status\":200,\"manager_reaches_the_snack_rules\":true,\"bad_role_status\":400,\"no_account_made\":true,\"nothing_left_behind\":true,\"say\":\"Nothing was made.\"}",
};

export const PREVH2 = {
  r8Counts: "{\"tables\":0,\"staff_rows\":0,\"snack_rows\":0,\"starter_hash_length\":0}",
  r8Data: "{\"reached_the_app\":true,\"menu_status\":200,\"menu_is_the_starter_snacks\":false,\"class_snack_not_here\":false,\"info_status\":200,\"special_table_answers\":true,\"orders_status\":200,\"sales_status\":200,\"staff_table_answers\":true,\"no_database_error\":true}",
  r8Word: "{\"signed_in_as_owner\":true,\"role_is_manager\":true,\"this_is_the_handoff_copy\":true,\"starter_word_status\":200,\"starter_word_refused\":false,\"say\":\"The setup word still signs in as owner. Change it on the Change password page now.\"}",
  r8Folder: "{\"files_in_folder\":2,\"placeholder_lines\":0,\"cookie_name_lines\":1,\"readme_steps\":0,\"other_password_lines\":1,\"starter_value_lines\":0,\"stored_value_lines\":0,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"\"}",
  r9Readme: "{\"readme_steps\":7,\"terminal_lines\":0,\"java_jar_lines\":1,\"port\":8081}",
  r9Cookies: "{\"cookie_names\":\"JSESSIONID\",\"jsessionid_size\":42}",
  r9Class: "{\"reached_the_app\":true,\"signed_in\":false,\"signed_in_as\":\"nobody\",\"this_is_the_class_copy\":true,\"this_is_the_handoff_copy\":false}",
  r9Trouble: "{\"reached_the_app\":true,\"menu_status\":200,\"info_status\":200,\"sign_in_status\":401,\"every_request_failed_on_the_database\":false}",
  r9Messages: "{\"port_in_use_says\":\"\",\"wrong_settings_say\":\"\",\"jar_missing_says\":\"\",\"settings_missing_says\":\"\"}",
  r10Handin: "{\"signed_in\":true,\"signed_in_as\":\"owner\",\"role\":\"manager\",\"not_the_starter_account\":false,\"staff_snacks_status\":200,\"manager_only_status\":200,\"manager_only_keys\":\"0\",\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"signed_out_keys\":\"timestamp,status,error,message,path\",\"this_is_the_handed_over_copy\":true}",
  r10Folder: "{\"folder_files\":2,\"placeholder_lines\":0,\"other_password_lines\":1,\"starter_value_lines\":0,\"stored_value_lines\":0,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
};

export const PREV_STAGE_H2: Record<string, string> = {
  r8Counts: "L7P2",
  r8Data: "L7P2",
  r8Word: "L8",
  r8Folder: "L8",
  r9Readme: "L8P2",
  r9Cookies: "L8D",
  r9Class: "L8D",
  r9Trouble: "L9",
  r9Messages: "L9",
  r10Handin: "L9",
  r10Folder: "L8",
};

export const TRAPH2: Record<string, { trap: string; answer: string }[]> = {
  r9Data: [
    { trap: "started from a folder without application.properties (the terminal-step README, followed literally)", answer: "{\"reached_the_app\":false,\"say\":\"The app did not answer this line. Are you on a page of the copy this task names, and is that copy running?\"}" },
    { trap: "the copy was pointed at the class database", answer: "{\"reached_the_app\":true,\"menu_status\":200,\"menu_is_the_starter_snacks\":false,\"class_snack_not_here\":false,\"info_status\":200,\"special_table_answers\":true,\"orders_status\":200,\"sales_status\":200,\"staff_table_answers\":true,\"no_database_error\":true}" },
  ],
  r10Counts: [
    { trap: "L6C", answer: "{\"print_lines\":1,\"wall_reads_servlet_path\":1,\"wall_reads_raw_address\":0,\"hash_in_pages\":0,\"datasource_lines_in_src\":3}" },
    { trap: "L3C", answer: "{\"print_lines\":0,\"wall_reads_servlet_path\":0,\"wall_reads_raw_address\":1,\"hash_in_pages\":0,\"datasource_lines_in_src\":3}" },
    { trap: "L7", answer: "{\"print_lines\":0,\"wall_reads_servlet_path\":1,\"wall_reads_raw_address\":0,\"hash_in_pages\":0,\"datasource_lines_in_src\":3}" },
  ],
  r10Stranger: [
    { trap: "L3B", answer: "{\"reached_the_app\":true,\"every_answer_as_expected\":false,\"first_surprise\":\"GET /api/summary answered 200\",\"refusals_have_the_five_keys\":false,\"wall_sentence_is_sign_in_first\":false,\"me_sentence_is_not_signed_in\":true,\"nothing_left_behind\":true}" },
    { trap: "L3C", answer: "{\"reached_the_app\":true,\"every_answer_as_expected\":false,\"first_surprise\":\"GET /api/staff;x=1/snacks answered 200\",\"refusals_have_the_five_keys\":false,\"wall_sentence_is_sign_in_first\":false,\"me_sentence_is_not_signed_in\":true,\"nothing_left_behind\":true}" },
    { trap: "L4A", answer: "{\"reached_the_app\":true,\"every_answer_as_expected\":false,\"first_surprise\":\"POST /api/orders answered 401\",\"refusals_have_the_five_keys\":true,\"wall_sentence_is_sign_in_first\":true,\"me_sentence_is_not_signed_in\":true,\"nothing_left_behind\":true}" },
    { trap: "L2B", answer: "{\"reached_the_app\":true,\"every_answer_as_expected\":false,\"first_surprise\":\"GET /api/staff/snacks answered 200\",\"refusals_have_the_five_keys\":false,\"wall_sentence_is_sign_in_first\":false,\"me_sentence_is_not_signed_in\":true,\"nothing_left_behind\":true}" },
    { trap: "the wall is not registered", answer: "{\"reached_the_app\":true,\"every_answer_as_expected\":false,\"first_surprise\":\"GET /api/staff/snacks answered 200\",\"refusals_have_the_five_keys\":false,\"wall_sentence_is_sign_in_first\":false,\"me_sentence_is_not_signed_in\":true,\"nothing_left_behind\":true}" },
  ],
  r10Manager: [
    { trap: "L2B", answer: "{\"signed_in_as_a_manager\":true,\"me_keys\":\"username,password_hash,role\",\"every_account_has_only_name_and_role\":false,\"no_hash_in_any_answer\":false,\"summary_status\":200,\"manager_reaches_the_snack_rules\":true,\"bad_role_status\":404,\"no_account_made\":true,\"nothing_left_behind\":true,\"say\":\"Nothing was made.\"}" },
    { trap: "signed out", answer: "{\"signed_in_as_a_manager\":false,\"say\":\"Sign in as a manager on login.html first, then come back to this page and run the line again\"}" },
  ],
};

export const WRONGH2 = {
  noSpecialsCounts: "{\"tables\":4,\"staff_rows\":1,\"snack_rows\":3,\"starter_hash_length\":60}",
  noSpecialsData: "{\"reached_the_app\":true,\"menu_status\":200,\"menu_is_the_starter_snacks\":true,\"class_snack_not_here\":true,\"info_status\":200,\"special_table_answers\":false,\"orders_status\":200,\"sales_status\":200,\"staff_table_answers\":true,\"no_database_error\":false}",
  noCookieFolder: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":0,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  classCopyHandin: "{\"signed_in\":true,\"signed_in_as\":\"owner\",\"role\":\"manager\",\"not_the_starter_account\":false,\"staff_snacks_status\":200,\"manager_only_status\":200,\"manager_only_keys\":\"0,1\",\"signed_out_status\":401,\"signed_out_sentence\":\"Sign in first\",\"signed_out_keys\":\"timestamp,status,error,message,path\",\"this_is_the_handed_over_copy\":false}",
  noPortTrouble: "{\"reached_the_app\":true,\"menu_status\":500,\"info_status\":500,\"sign_in_status\":500,\"menu_sentence\":\"Failed to obtain JDBC Connection\",\"every_request_failed_on_the_database\":true,\"asked_only_the_menu\":true,\"say\":\"The menu answered 500, so the line stopped there: one failed request is the answer.\"}",
  originalJarFolder: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":1,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":0,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar.original\",\"readme_jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  readmeOtherJar: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":1,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"my-canteen.jar\"}",
  originalJarHandin: "{\"folder_files\":4,\"placeholder_lines\":2,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":0,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar.original\"}",
  port8080Readme: "{\"readme_steps\":7,\"terminal_lines\":1,\"java_jar_lines\":1,\"port\":8080}",
  signedOutCookies: "{\"cookie_names\":\"\",\"jsessionid_size\":0}",
  otherStoredValueFolder: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":1,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":0,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  extraStoredValueFolder: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":1,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":2,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  otherStoredValueHandin: "{\"folder_files\":4,\"placeholder_lines\":2,\"other_password_lines\":0,\"starter_value_lines\":0,\"stored_value_lines\":1,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  extraStoredValueHandin: "{\"folder_files\":4,\"placeholder_lines\":2,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":2,\"jar_settings_lines\":0,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  oldJarFolder: "{\"files_in_folder\":4,\"placeholder_lines\":2,\"cookie_name_lines\":1,\"readme_steps\":7,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":3,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\",\"readme_jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
  oldJarHandin: "{\"folder_files\":4,\"placeholder_lines\":2,\"other_password_lines\":0,\"starter_value_lines\":1,\"stored_value_lines\":1,\"jar_settings_lines\":3,\"jar_session_lines\":1,\"jar_name\":\"canteen-web-0.0.1-SNAPSHOT.jar\"}",
};
