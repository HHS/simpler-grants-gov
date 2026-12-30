/*
  Answers: how the applicant's answers leave the form.
*/

/*
  Deprecated: the save action reads answers from the HTML <form>'s FormData, so every input
  needs its SGG field name. Delete once the page saves the JSON Forms data from onChange.
*/

export { dataPathToHtmlName } from "./sgg/dataPathToHtmlName";
