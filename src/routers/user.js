const express = require('express');
const User = require('../models/user');
const userAuth = require('../middlewares/auth');
const connectionDb = require('../models/connection');


const userRouter = express.Router();

const USER_SAFE_DATA = 'firstName lastName profileImage skill'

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
        const logginedUser = req.user;
        let limit = parseInt(req.query.limit) || 10;
        limit = limit > 50 ? 50 : limit;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;


        const connections = await connectionDb.find({
            $or: [
                { fromUser: logginedUser._id },
                { toUser: logginedUser._id }
            ]
        }).select('fromUser toUser');
        const hideUser = new Set();
        connections.forEach((req) => {
            hideUser.add(req.fromUser.toString());
            hideUser.add(req.toUser.toString());
        });

        const data = await User.find({
            $and: [
                { _id: { $nin: Array.from(hideUser) } },
                { _id: { $ne: logginedUser._id } }
            ]
        }).select(USER_SAFE_DATA).skip(skip).limit(limit);

        res.json(data);
    } catch (error) {
        res.status(401).send({ 'Status': false, 'message': error.message });
    }
});

// get add requests
userRouter.get('/user/request/recevied', userAuth, async (req, res) => {

    try {
        const logginedUser = req.user;
        const requestList = await connectionDb.find({
            toUser: logginedUser._id,
            status: 'interested'
        }).populate('fromUser', USER_SAFE_DATA);
        console.log('logginedUser id: ' + logginedUser._id);
        if (!requestList) {
            return res.status(404).send({ status: false, message: 'fails to found connections' });
        }

        return res.status(200).send({ status: true, data: requestList });
    } catch (error) {
        return res.status(401).send({ 'Status': false, 'message': error.message });
    }

});

userRouter.get('/user/connections', userAuth, async (req, res) => {

    try {
        const logginedUser = req.user;

        const connections = await connectionDb.find({
            $or: [
                { fromUser: logginedUser._id, status: 'accepted' },
                { toUser: logginedUser._id, status: 'accepted' }
            ]
        }).populate('fromUser', USER_SAFE_DATA).populate('toUser', USER_SAFE_DATA);
        const data = connections.map((row) => {
            if (row.fromUser._id.toString() === logginedUser._id.toString()) {
                return row.toUser;
            }
            return row.fromUser;

        });
        return res.send({ data: data });
    } catch (error) {
        return res.status(404).send({ status: false, message: error.message });
    }
});

module.exports = userRouter;