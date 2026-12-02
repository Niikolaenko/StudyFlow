const User = require('./User');
const Subject = require('./Subject');
const Task = require('./Task');
const Subtask = require('./Subtask');
const Comment = require('./Comment');
const ScheduleEntry = require('./ScheduleEntry');

// ==========================================
// User relationships
// ==========================================

User.hasMany(Subject, {
  foreignKey: 'userId',
  as: 'subjects',
  onDelete: 'CASCADE',
});

Subject.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// ==========================================
// User and Task relationships
// ==========================================

User.hasMany(Task, {
  foreignKey: 'userId',
  as: 'tasks',
  onDelete: 'CASCADE',
});

Task.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// ==========================================
// Subject and Task relationships
// ==========================================

Subject.hasMany(Task, {
  foreignKey: 'subjectId',
  as: 'tasks',
  onDelete: 'SET NULL',
});

Task.belongsTo(Subject, {
  foreignKey: 'subjectId',
  as: 'subject',
});

// ==========================================
// Task and Subtask relationships
// ==========================================

Task.hasMany(Subtask, {
  foreignKey: 'taskId',
  as: 'subtasks',
  onDelete: 'CASCADE',
});

Subtask.belongsTo(Task, {
  foreignKey: 'taskId',
  as: 'task',
});

// ==========================================
// Task and Comment relationships
// ==========================================

Task.hasMany(Comment, {
  foreignKey: 'taskId',
  as: 'comments',
  onDelete: 'CASCADE',
});

Comment.belongsTo(Task, {
  foreignKey: 'taskId',
  as: 'task',
});

// ==========================================
// User and Comment relationships
// ==========================================

User.hasMany(Comment, {
  foreignKey: 'userId',
  as: 'comments',
  onDelete: 'CASCADE',
});

Comment.belongsTo(User, {
  foreignKey: 'userId',
  as: 'author',
});

// ==========================================
// User and ScheduleEntry relationships
// ==========================================

User.hasMany(ScheduleEntry, {
  foreignKey: 'userId',
  as: 'scheduleEntries',
  onDelete: 'CASCADE',
});

ScheduleEntry.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
});

// ==========================================
// Subject and ScheduleEntry relationships
// ==========================================

Subject.hasMany(ScheduleEntry, {
  foreignKey: 'subjectId',
  as: 'scheduleEntries',
  onDelete: 'SET NULL',
});

ScheduleEntry.belongsTo(Subject, {
  foreignKey: 'subjectId',
  as: 'subject',
});

// ==========================================
// Export models
// ==========================================

module.exports = {
  User,
  Subject,
  Task,
  Subtask,
  Comment,
  ScheduleEntry,
};
