import sequelize from "../../../lib/db";

export const runtime = "nodejs";

export async function GET() {
    return Response.json({
        success: true,
        dialect: sequelize.getDialect(),
    });
}