const { DataTypes } = require("sequelize");
const sequelize = require("../connection/dbconnection");

const message = sequelize.define("message", {
  sender: {
    type: DataTypes.STRING,
    allowNull: false
  },
  receiver: {
    type: DataTypes.STRING,
    allowNull: false
  },
  text: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  deletedFor: {
  type: DataTypes.STRING,
  defaultValue: ""
}

});

module.exports = message;
