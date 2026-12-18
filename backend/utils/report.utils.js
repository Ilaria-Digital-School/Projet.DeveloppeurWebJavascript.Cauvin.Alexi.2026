import Report from "../models/report.model.js";

export const resolveReports = async ( targetType, targetId, adminId = null ) => {

    const targetIds = Array.isArray(targetId)
        ? targetId
        : [targetId];

    if (targetIds.length === 0) {
        return 0;
    }

    const result = await Report.updateMany(
        {
            targetType: targetType,
            targetId: { $in: targetIds },
            status: "pending"
        },
        {
            $set: {
                status: "resolved",
                reviewedBy: adminId,
                reviewedAt: new Date()
            }
        },
        {
            runValidators: true
        }
    );

    return result.modifiedCount;
}