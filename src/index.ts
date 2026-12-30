// The package's public entry.
export type { ActivityRole, ActivityTypeCode, AgeCategory, FoundPerson, OwnerShown, Roster, RosterPerson, StudyItem } from './types';
export { ACTIVITY_TYPES, activityDeleteLabel, activityDeleteNotice, activityTypeFromParam, binConfirmText, binLabel, itemBinConfirmText, facilitatorWords, participantWords } from './words';
export type { FacilitatorWords, ParticipantWords } from './words';
export { DATE_NOT_RECORDED, formatActivityDate, formatDate, localToday, type DatePrecision } from './dates';
export { areaChoiceBody, ownerBody, ownerName, ownerNucleus, ownerParam } from './owner';
export { parseActivityChange } from './changeBody';
export type { ActivityChangeBody, EndedItem } from './changeBody';
// Editing a finished activity, an activity's dates and a completed item (#68).
export * from './finishedEdits';
export { ActivityDatesFlow, datesChange, EndedAddFlow, endedAddChange, endedItemChoices, type DatedActivity, type EndedAddActivity } from './FinishedFlows';
export { ActivityUiProvider, useActivityUi } from './context';
export type { AfterCreateProps, ArchivedBannerProps, CompletionGuideProps, ArchivedBannerSlot, CautionProps, CommentProps, RecordLocationProps, ActivityClient, ActivityUi, AddNewProps, SrpCheckAnswer, PersonLineProps, PersonNameProps, ScreenProps } from './context';
export { default as FlowScreen, leaveGuard } from './FlowScreen';
export { DateField } from './DateField';
export { CreateFlow } from './CreateFlow';
export type { AreaPlaces, Send } from './CreateFlow';
// Ending an item or an activity, and correcting a completed item (#21).
export { CompleteFlow, CorrectFlow, itemCorrections, SuspendFlow } from './EndingFlows';
export * from './ending';
export { hiddenText, othersLines, personName, removeLabel } from './roster';
export { createSearchSchedule } from './searchSchedule';
export { searchByName } from './searchByName';
export { FindPicker } from './FindPicker';
export { findRows, flatOptions } from './findOptions';
export type { FindGroup, FindOption } from './findOptions';
export { default as PersonSearch, ActivityPersonSearch } from './PersonSearch';
export { CurrentTick, NO_CREDIT_TEXT, RosterPeople, removable, type RosterBin, type RosterCheck, type RosterRow } from './RosterPeople';
export { changeWaits, itemRows, rosterRows, type RosterRows, type RowChange, type RowsActivity, type RowsBin, type RowsCheck } from './rosterRows';
export { activityTopLine } from './topLine';
// Changes waiting for SRP, drawn on the activity, and the "−" that cancels a waiting add (#58).
export * from './waitingChanges';
export { BinButton, ENDED_REMOVE_CONFIRM, RemoveButton, RemoveConfirm } from './RemoveButton';
// A confirmed delete at the bottom of a page (#60).
export { DeleteZone, deleteConfirmed, deleteCountLine, deleteZoneCount, type ActivityDeleteImpact, type DeleteCount } from './DeleteZone';
export { AddPersonScreen } from './AddPersonScreen';
// The person form: its logic, then its fields.
export * from './person/personEdit';
export * from './person/itemEntries';
export * from './person/estimatedAge';
export * from './person/addPerson';
export * from './person/addressSuggest';
export * from './person/addressGroups';
export * from './person/tagOptions';
export * from './person/personName';
export * from './person/personActions';
export * from './person/people';
export type { AddressLocation, NucleusRef, PersonDetails, PersonDetailsCore, PersonDetailsExtra, PersonName, PersonValues } from './person/types';
export { btn } from './person/shared';
export { default as Modal } from './person/Modal';
export { closeGuard, onEscapeKey, pushEscape } from './person/Modal';
export * from './person/useVisibleArea';
export * from './person/Shown';
export * from './person/FieldNote';
export * from './person/ListField';
export * from './person/ContactsField';
export * from './person/ItemField';
export * from './person/TagPicker';
export * from './person/KeepRoles';
export * from './person/NeighborhoodField';
export * from './person/howKnown';
export type { Match, PersonDetailsAnswer } from './person/types';
export { PersonDetailsEditor } from './person/PersonDetailsEditor';
export { AddPerson, MatchList, matchQuery } from './person/AddPersonModal';
export { EntriesField } from './person/EntriesField';
export * from './person/matches';
export type { StudyPlace } from './person/types';
// A person's history (#31): the SRP check, its texts and types, and one entry's row and wording.
export * from './history/srpCheck';
export { SrpCheckStatus, SrpCheckView } from './history/SrpCheckStatus';
export * from './history/activityRecord';
export * from './history/ownDates';
export { ActivityRecordRow } from './history/ActivityRecordRow';
// A person's history as one list (#33).
export * from './history/historyLines';
export { usePersonCheck, type PersonCheck } from './history/usePersonCheck';
export { HistoryStatus, PersonHistory } from './history/PersonHistory';
