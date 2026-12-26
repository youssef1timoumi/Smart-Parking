// RabbitMQ events on the topic exchange "parking.events".
//  publish(key, payload)              adds a unique eventId; kept in an outbox until RabbitMQ is up
//  subscribe(queue, keys, handler)    durable queue; ack only after handler() succeeded
// Without RABBITMQ_URL the service still runs (events are just kept in memory and logged).
const crypto = require('crypto');
const amqp = require('amqplib');
const config = require('./config');

const EXCHANGE = 'parking.events';
let channel = null;
const outbox = [];             // events published while RabbitMQ was down
const subscriptions = [];      // re-bound after a reconnect

async function connectEvents() {
  if (!config.rabbitUrl) { console.log('[events] RABBITMQ_URL not set: events disabled'); return; }
  try {
    const conn = await amqp.connect(config.rabbitUrl);
    conn.on('error', () => {});
    conn.on('close', () => { channel = null; console.log('[events] RabbitMQ connection closed, retrying in 5 s'); setTimeout(connectEvents, 5000); });
    channel = await conn.createChannel();
    await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
    await channel.prefetch(10);
    console.log('[events] connected to RabbitMQ');
    for (const s of subscriptions) await bind(s);
    while (outbox.length && channel) send(outbox.shift());
  } catch (e) {
    console.log(`[events] RabbitMQ not ready (${e.message}), retrying in 3 s`);
    setTimeout(connectEvents, 3000);
  }
}

function send({ key, message }) {
  channel.publish(EXCHANGE, key, Buffer.from(JSON.stringify(message)), { persistent: true, contentType: 'application/json' });
}

function publish(key, payload) {
  const message = { eventId: crypto.randomUUID(), type: key, at: new Date().toISOString(), source: config.serviceName, ...payload };
  if (channel) send({ key, message });
  else { outbox.push({ key, message }); console.log(`[events] queued ${key} until RabbitMQ is up (${outbox.length} waiting)`); }
  return message;
}

async function bind({ queue, keys, handler }) {
  await channel.assertQueue(queue, { durable: true });
  for (const k of keys) await channel.bindQueue(queue, EXCHANGE, k);
  await channel.consume(queue, async (msg) => {
    if (!msg) return;
    try {
      await handler(msg.fields.routingKey, JSON.parse(msg.content.toString()));
      channel.ack(msg);
    } catch (e) {
      console.error(`[events] ${queue} failed on ${msg.fields.routingKey}: ${e.message}`);
      channel.nack(msg, false, !msg.fields.redelivered);   // retry once, then drop
    }
  });
  console.log(`[events] consuming ${queue} <- ${keys.join(', ')}`);
}

async function subscribe(queue, keys, handler) {
  const s = { queue, keys, handler };
  subscriptions.push(s);
  if (channel) await bind(s);
}

module.exports = { connectEvents, publish, subscribe, EXCHANGE };
