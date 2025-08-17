const amqp = require('amqplib');
const logger = require('./logger');

let connection = null;
let channel = null;

const EXCHANGE_NAME = 'facebook_events';

async function connectRabbbitMQ() {
    try {
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await connection.createChannel();

        await channel.assertExchange(EXCHANGE_NAME, 'topic', {durable : false});
        logger.info('Connected with rabbit mq');
        return channel;
    } catch (e) {
        logger.error('Error connecting to rabbit mq', e)   
    }
}

async function publishEvent(routingKey, message){
    if(!channel){
        await connectRabbbitMQ();
    }

    channel.publish(
        EXCHANGE_NAME,
        routingKey,
        Buffer.from(JSON.stringify(message))
    );
    logger.info(`Event published : ${routingKey}`);
}

module.exports = { connectRabbbitMQ, publishEvent }