// unit3-week10 · Lessons 6 to 10 — what a real app answered to every json-check task, captured from a real
// Spring Boot 4.1.1 build on MySQL 8.0 (headless Chrome, 2026-11-18), the same way as captured.ts.
//
// EX: the finished stage's answer (the task's `example`). PREV: the answer of the stage BEFORE the task's
// feature: the lesson's own first version (the rules without @Valid, the advice that answers plain text, the
// app with no handler for a bad sort, the pages before their rules were removed). The stages are named in
// validation-snippets.ts. A task with no PREV is a behaviour-preserving one (see week10.test.ts). Ids,
// timestamps and the random snack and order numbers differ on every run; the shape and the statuses are what
// matter. Never shown to students.

export const EXV = {
  r9SpecialOrders: "{\"special_form_repeats_a_rule\":false,\"orders_js_sets_limits\":false,\"no_rule_left\":true}",
  r6Refused: "{\"statuses\":\"400,400,400,400,400,400\",\"all_refused\":true,\"none_written\":true,\"refusal_keys\":\"timestamp,status,error,message,path\",\"refusal_message\":\"Validation failed for object='snack'. Error count: 1\",\"refusal_has_message\":true,\"cleaned_up\":true}",
  r6Edges: "{\"accepts_50_characters\":true,\"accepts_price_1\":true,\"accepts_price_1000\":true,\"refuses_51_characters\":true,\"refusal_message\":\"Validation failed for object='snack'. Error count: 1\",\"refuses_price_1001\":true,\"refuses_price_0\":true,\"cleaned_up\":true}",
  r6AddPage: "{\"on_page\":true,\"message_on_page\":\"Sorry: Validation failed for object='snack'. Error count: 1\",\"starts_with_sorry\":true,\"nothing_added\":true}",
  r6StaffPage: "{\"on_page\":true,\"message_on_page\":\"Sorry: Validation failed for object='snack'. Error count: 1\",\"starts_with_sorry\":true,\"nothing_added\":true,\"rows_unchanged\":true}",
  r7Add: "{\"blank_name\":\"name must not be blank\",\"keys\":\"timestamp,status,error,message,path\",\"timestamp_looks_right\":true,\"long_name\":\"name must be at most 50 characters\",\"price_low\":\"price must be from 1 to 1000\",\"price_high\":\"price must be from 1 to 1000\",\"id_low\":\"snack_id must be 1 or more\",\"cleaned_up\":true}",
  r7Update: "{\"update_blank_name\":\"name must not be blank\",\"update_to_a_browser_is_json\":true,\"update_long_name\":\"name must be at most 50 characters\",\"update_price_low\":\"price must be from 1 to 1000\",\"update_price_high\":\"price must be from 1 to 1000\",\"snack_left_alone\":true,\"good_update_status\":200,\"rules_before_lookup\":true,\"cleaned_up\":true}",
  r7AddPage: "{\"on_page\":true,\"message_on_page\":\"Sorry: name must not be blank\",\"starts_with_sorry\":true,\"nothing_added\":true}",
  r7EditPage: "{\"on_edit_page\":true,\"message_on_page\":\"Sorry: price must be from 1 to 1000\",\"price_unchanged\":true}",
  r8Orders: "{\"place_good_status\":201,\"place_zero\":\"qty must be from 1 to 20\",\"place_zero_to_a_browser_is_json\":true,\"place_21\":\"qty must be from 1 to 20\",\"change_zero\":\"qty must be from 1 to 20\",\"change_21\":\"qty must be from 1 to 20\",\"order_left_alone\":true,\"rules_before_lookup\":true,\"good_change_status\":200,\"cleaned_up\":true}",
  r8SpecialSort: "{\"has_special\":true,\"special_zero\":\"special_price must be from 1 to 1000\",\"special_1001\":\"special_price must be from 1 to 1000\",\"special_zero_to_a_browser_is_json\":true,\"special_put_back\":true,\"sort_bad_status\":400,\"sort_bad\":\"sort must be price or name\",\"sort_bad_keys\":\"timestamp,status,error,message,path\",\"sort_bad_to_a_browser_is_json\":true,\"sort_price_status\":200,\"sort_name_status\":200}",
  r8OneShape: "{\"missing_snack_status\":404,\"missing_snack_keys\":\"timestamp,status,error,message,path\",\"missing_snack_message\":\"No snack with id 99999\",\"browser_missing_snack_is_json\":true,\"browser_missing_snack_shape\":\"timestamp,status,error,message,path\",\"missing_order_status\":404,\"missing_order_keys\":\"timestamp,status,error,message,path\",\"kutsinta_has_sales\":true,\"conflict_status\":409,\"conflict_keys\":\"timestamp,status,error,message,path\",\"conflict_message\":\"Snack 90 is used by a sale or a special\",\"duplicate_status\":409,\"duplicate_keys\":\"timestamp,status,error,message,path\",\"duplicate_message\":\"Snack 21426 already exists\",\"invalid_body_status\":400,\"invalid_body_keys\":\"timestamp,status,error,message,path\",\"invalid_sort_status\":400,\"invalid_sort_keys\":\"timestamp,status,error,message,path\",\"unreadable_status\":400,\"unreadable_keys\":\"timestamp,status,error,message,path\",\"wrong_method_status\":405,\"wrong_method_keys\":\"timestamp,status,error,message,path\",\"all_same_keys\":true,\"kinds_checked\":8}",
  r8Board: "{\"on_board\":true,\"row_found\":true,\"message_on_page\":\"Sorry: qty must be from 1 to 20\",\"order_unchanged\":true}",
  r8SpecialPage: "{\"on_special_page\":true,\"has_special\":true,\"message_on_page\":\"Sorry: special_price must be from 1 to 1000\",\"price_unchanged\":true}",
  r9Ten: "{\"asked\":10,\"distinct_answers\":1,\"always_the_same\":true,\"answer\":\"name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more\",\"has_all_three\":true}",
  r9Several: "{\"three_bad\":\"name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more\",\"two_bad\":\"name must not be blank; price must be from 1 to 1000\",\"one_bad\":\"price must be from 1 to 1000\",\"update_two_bad\":\"name must not be blank; price must be from 1 to 1000\",\"update_status\":400,\"kutsinta_left_alone\":true,\"cleaned_up\":true}",
  r9AddPage: "{\"on_add_page\":true,\"message_on_page\":\"Sorry: name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more\",\"the_app_answered\":true,\"all_three_sentences\":true,\"nothing_added\":true,\"page_has_no_rules_left\":true}",
  r9StaffPage: "{\"on_staff_page\":true,\"message_on_page\":\"Sorry: name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more\",\"all_three_sentences\":true,\"nothing_added\":true,\"page_has_no_rules_left\":true}",
  r9EditPage: "{\"on_edit_page\":true,\"message_on_page\":\"Sorry: name must not be blank; price must be from 1 to 1000\",\"both_sentences\":true,\"kutsinta_unchanged\":true,\"page_has_no_rules_left\":true}",
  r9OrderPage: "{\"on_order_page\":true,\"plus_goes_past_20\":true,\"receipt\":\"Sorry: qty must be from 1 to 20\",\"submit_blocked\":false,\"minus_goes_below_1\":true,\"the_app_refused\":true}",
  r10Six: "{\"has_special\":true,\"refusals_right\":6,\"refusals_expected\":6,\"all_refusals_right\":true}",
  r10Pages: "{\"forms_repeating_a_rule\":[],\"orders_js_sets_limits\":false,\"order_page_found\":true,\"plus_at_20\":21,\"minus_at_1\":0,\"order_js_clamps_qty\":false,\"no_rule_left_in_pages\":true}",
  r10Gauntlet: "{\"statuses\":\"201,400,400,400,201,400\",\"slices_zero\":\"slices must be from 1 to 12\",\"kind_blank\":\"kind must not be blank\",\"two_problems\":\"note must be at most 20 characters; slices must be from 1 to 12\",\"note_missing_is_fine\":true,\"kind_missing\":\"kind must not be blank\"}",
  r8Search: "{\"bad_request\":0,\"valid\":5,\"pattern\":1,\"less_than_1\":0,\"greater_than_20\":0}",
  r10Search: "{\"bad_request\":0,\"valid\":5,\"pattern\":1,\"is_blank\":0}",
  r6Search: "{\"not_blank\":1,\"size\":1,\"min\":2,\"max\":1,\"add_valid\":1}",
};

export const PREVV = {
  r9SpecialOrders: "{\"special_form_repeats_a_rule\":true,\"orders_js_sets_limits\":true,\"no_rule_left\":false}",
  r7Add: "{\"blank_name\":\"Validation failed for object='snack'. Error count: 1\",\"keys\":\"timestamp,status,error,message,path\",\"timestamp_looks_right\":true,\"long_name\":\"Validation failed for object='snack'. Error count: 1\",\"price_low\":\"Validation failed for object='snack'. Error count: 1\",\"price_high\":\"Validation failed for object='snack'. Error count: 1\",\"id_low\":\"Validation failed for object='snack'. Error count: 1\",\"cleaned_up\":true}",
  r7AddPage: "{\"on_page\":true,\"message_on_page\":\"Sorry: Validation failed for object='snack'. Error count: 1\",\"starts_with_sorry\":true,\"nothing_added\":true}",
  r6Refused: "{\"statuses\":\"400,400,400,400,400,400\",\"all_refused\":true,\"none_written\":true,\"refusal_keys\":\"timestamp,status,error,message,path\",\"refusal_message\":\"name must not be blank\",\"refusal_has_message\":true,\"cleaned_up\":true}",
  r6Edges: "{\"accepts_50_characters\":true,\"accepts_price_1\":true,\"accepts_price_1000\":true,\"refuses_51_characters\":true,\"refusal_message\":\"name must be at most 50 characters\",\"refuses_price_1001\":true,\"refuses_price_0\":true,\"cleaned_up\":true}",
  r6AddPage: "{\"on_page\":true,\"message_on_page\":\"Sorry: name must not be blank\",\"starts_with_sorry\":true,\"nothing_added\":true}",
  r6StaffPage: "{\"on_page\":true,\"message_on_page\":\"Sorry: name must not be blank\",\"starts_with_sorry\":true,\"nothing_added\":true,\"rows_unchanged\":true}",
  r8Orders: "{\"place_good_status\":201,\"place_zero\":\"qty must be from 1 to 20\",\"place_zero_to_a_browser_is_json\":false,\"place_21\":\"qty must be from 1 to 20\",\"change_zero\":\"qty must be from 1 to 20\",\"change_21\":\"qty must be from 1 to 20\",\"order_left_alone\":true,\"rules_before_lookup\":true,\"good_change_status\":200,\"cleaned_up\":true}",
  r8SpecialSort: "{\"has_special\":true,\"special_zero\":\"special_price must be from 1 to 1000\",\"special_1001\":\"special_price must be from 1 to 1000\",\"special_zero_to_a_browser_is_json\":false,\"special_put_back\":true,\"sort_bad_status\":400,\"sort_bad\":\"sort must be price or name\",\"sort_bad_keys\":\"timestamp,status,error,message,path\",\"sort_bad_to_a_browser_is_json\":false,\"sort_price_status\":200,\"sort_name_status\":200}",
  r8OneShape: "{\"missing_snack_status\":404,\"missing_snack_keys\":\"timestamp,status,error,message,path\",\"missing_snack_message\":\"No snack with id 99999\",\"browser_missing_snack_is_json\":false,\"browser_missing_snack_shape\":\"not an object\",\"missing_order_status\":404,\"missing_order_keys\":\"timestamp,status,error,message,path\",\"kutsinta_has_sales\":true,\"conflict_status\":409,\"conflict_keys\":\"timestamp,status,error,message,path\",\"conflict_message\":\"Snack 90 is used by a sale or a special\",\"duplicate_status\":409,\"duplicate_keys\":\"timestamp,status,error,message,path\",\"duplicate_message\":\"Snack 76038 already exists\",\"invalid_body_status\":400,\"invalid_body_keys\":\"timestamp,status,error,message,path\",\"invalid_sort_status\":400,\"invalid_sort_keys\":\"timestamp,status,error,message,path\",\"unreadable_status\":400,\"unreadable_keys\":\"timestamp,status,error,message,path\",\"wrong_method_status\":405,\"wrong_method_keys\":\"timestamp,status,error,message,path\",\"all_same_keys\":true,\"kinds_checked\":8}",
  r9Ten: "{\"asked\":10,\"distinct_answers\":3,\"always_the_same\":false,\"answer\":\"price must be from 1 to 1000\",\"has_all_three\":false}",
  r9Several: "{\"three_bad\":\"name must not be blank\",\"two_bad\":\"price must be from 1 to 1000\",\"one_bad\":\"price must be from 1 to 1000\",\"update_two_bad\":\"name must not be blank\",\"update_status\":400,\"kutsinta_left_alone\":true,\"cleaned_up\":true}",
  r9AddPage: "{\"on_add_page\":true,\"message_on_page\":\"\",\"the_app_answered\":false,\"all_three_sentences\":false,\"nothing_added\":true,\"page_has_no_rules_left\":false}",
  r9StaffPage: "{\"on_staff_page\":true,\"message_on_page\":\"\",\"all_three_sentences\":false,\"nothing_added\":true,\"page_has_no_rules_left\":false}",
  r9EditPage: "{\"on_edit_page\":true,\"message_on_page\":\"\",\"both_sentences\":false,\"kutsinta_unchanged\":true,\"page_has_no_rules_left\":false}",
  r9OrderPage: "{\"on_order_page\":true,\"plus_goes_past_20\":false,\"receipt\":\"Order 5: 20 × Banana cue = ₱300\",\"submit_blocked\":false,\"minus_goes_below_1\":false,\"the_app_refused\":false}",
  r10Gauntlet: "{\"statuses\":\"404,404,404,404,404,404\",\"slices_zero\":\"No static resource api/practice/loaves.\",\"kind_blank\":\"No static resource api/practice/loaves.\",\"two_problems\":\"No static resource api/practice/loaves.\",\"note_missing_is_fine\":false,\"kind_missing\":\"No static resource api/practice/loaves.\"}",
  r7Update: "{\"update_blank_name\":\"name must not be blank\",\"update_to_a_browser_is_json\":false,\"update_long_name\":\"name must be at most 50 characters\",\"update_price_low\":\"price must be from 1 to 1000\",\"update_price_high\":\"price must be from 1 to 1000\",\"snack_left_alone\":true,\"good_update_status\":200,\"rules_before_lookup\":true,\"cleaned_up\":true}",
  r8Search: "{\"bad_request\":4,\"valid\":2,\"pattern\":0,\"less_than_1\":3,\"greater_than_20\":2}",
  r6Search: "{\"not_blank\":0,\"size\":0,\"min\":0,\"max\":0,\"add_valid\":0}",
};

/** The stage each PREVV answer came from: the stage the student ARRIVES at the lesson with (week10.test.ts checks it). */
export const PREV_STAGE: Record<string, string> = {
  r9SpecialOrders: "V8",
  r7Add: "V6",
  r7AddPage: "V6",
  r6Refused: "D5",
  r6Edges: "D5",
  r6AddPage: "D5",
  r6StaffPage: "D5",
  r8Orders: "V7",
  r8SpecialSort: "V7",
  r8OneShape: "V7",
  r9Ten: "V8",
  r9Several: "V8",
  r9AddPage: "V8",
  r9StaffPage: "V8",
  r9EditPage: "V8",
  r9OrderPage: "V8",
  r10Gauntlet: "V9",
  r7Update: "V6",
  r8Search: "V7",
  r6Search: "D5",
};
