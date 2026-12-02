const express = require('express');
const User = require('../models/user');
const userAuth = require('../middlewares/auth');
const connectionDb = require('../models/connection');


const userRouter = express.Router();

// delete user
userRouter.delete('/user', async (req, res) => {
    const id = req.body.userId;
    try {
        await User.findByIdAndDelete(id);
        res.status(200).send({ 'Status': true, 'message': 'User delete successfully' });
    } catch (error) {
        res.status(401).send({ 'Status': false, 'message': error });
    }
});

// get all user
userRouter.get('/feed', userAuth, async (req, res) => {
    try {
        const users = await User.find({});
        res.status(200).send(users);
    } catch (error) {
        res.status(401).send({ 'Status': false, 'message': error });
    }
});

// get add requests
userRouter.get('/user/request/recevied', userAuth, async (req, res) => {

    try {
        const logginedUser = req.user;
        const requestList = await connectionDb.find({
            toUser: logginedUser._id,
            status: 'interested'
        }).populate('fromUser', 'fisrtName lastName profileImage skill');
        console.log('logginedUser id: ' + logginedUser._id);
        if (!requestList) {
            return res.status(404).send({ status: false, message: 'fails to found connections' });
        }

        return res.status(200).send({ status: true, data: requestList });
    } catch (error) {
        return res.status(401).send({ 'Status': false, 'message': error.message });
    }

});



module.exports = userRouter;