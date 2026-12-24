/** V1 typed database contracts. All IDs are stable opaque strings; no existing state is mutated. */
export type RecordId = string;
export type SpaceId = string;
export type PropertyType = 'text'|'number'|'checkbox'|'date'|'select'|'multi_select'|'url'|'email'|'relation';
export type ViewType = 'table'|'board'|'calendar'|'list'|'gallery';
export interface DatabaseDefinition {id:string;spaceId:SpaceId|null;name:string;description:string|null;createdAt:string;updatedAt:string}
export interface PropertyDefinition {id:string;databaseId:string;name:string;type:PropertyType;required:boolean;config:Record<string,unknown>;position:number}
export interface DatabaseRecord {id:RecordId;databaseId:string;title:string;createdAt:string;updatedAt:string;archivedAt:string|null;legacySource:string|null;legacyId:string|null}
export interface RecordPropertyValue {recordId:RecordId;propertyId:string;value:unknown}
export interface RecordRelation {id:string;sourceRecordId:RecordId;targetRecordId:RecordId;propertyId:string|null;createdAt:string}
export interface DatabaseView {id:string;databaseId:string;name:string;type:ViewType;config:Record<string,unknown>;position:number}
export interface DatabaseMigrationLink {sourceKind:string;sourceId:string;recordId:RecordId;createdAt:string}
export interface DatabasePage<T> {items:T[];nextCursor:string|null}
