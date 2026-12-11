import { Sequelize } from "sequelize";
import mysql2 from "mysql2";

const sequelize = new Sequelize(
    "test_db",
    "test_user",
    "test_password",
    {
        host: "localhost",
        dialect: "mysql",
        dialectModule: mysql2,
        logging: false,
    }
);

export default sequelize;