/* Chạy nếu bạn ĐÃ có database từ bản trước. Chạy nhiều lần không lỗi. */
USE TaskFlowDB;
GO
IF COL_LENGTH('Comments','EditedAt') IS NULL ALTER TABLE Comments ADD EditedAt DATETIME2 NULL;
IF COL_LENGTH('ProjectMembers','IsPinned') IS NULL ALTER TABLE ProjectMembers ADD IsPinned BIT NOT NULL CONSTRAINT DF_PM_Pinned DEFAULT 0;
GO
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_PM_User' AND object_id = OBJECT_ID('ProjectMembers'))
    DROP INDEX IX_PM_User ON ProjectMembers;
CREATE INDEX IX_PM_User ON ProjectMembers(UserId) INCLUDE (Role, IsPinned);
GO
