/* Chạy nếu bạn ĐÃ có database từ bản trước. Chạy nhiều lần không lỗi. */
USE TaskFlowDB;
GO
IF OBJECT_ID('TaskDependencies') IS NULL
BEGIN
    CREATE TABLE TaskDependencies (
        TaskId      INT NOT NULL CONSTRAINT FK_TD_Task REFERENCES Tasks(Id) ON DELETE CASCADE,
        DependsOnId INT NOT NULL CONSTRAINT FK_TD_DependsOn REFERENCES Tasks(Id),
        CONSTRAINT PK_TaskDependencies PRIMARY KEY (TaskId, DependsOnId),
        CONSTRAINT CK_TD_NotSelf CHECK (TaskId <> DependsOnId)
    );
    CREATE INDEX IX_TD_DependsOn ON TaskDependencies(DependsOnId);
END
GO
