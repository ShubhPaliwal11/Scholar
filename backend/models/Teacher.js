const mongoose = require('mongoose')
const ALLOWED_ROLES = ['teacher','student']
const teacherSchema = new mongoose.Schema(
    {
        name : {
            type : String ,
            required : true ,
            trim : true
        },

        email:{
            type : String , 
            required : true,
            trim : true, 
            lowercase : true
        },

        role : {
            type  : String ,
            required :  true , 
            enum : ALLOWED_ROLES , 
            default : 'teacher'
        },

        passwordHash : {
            type : String , 
            required : true,
            select : false,
        }

    },  
    {
        timestamps : true
    }
)

teacherSchema.index({email:1} , {unique : true})

module.exports = mongoose.model('teacher',teacherSchema);