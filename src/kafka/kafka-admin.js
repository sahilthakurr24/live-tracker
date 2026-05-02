import { kafkaClient } from "./kafka-client.js";

async function setup() {
  const admin = kafkaClient.admin();
  console.log("kafka admin connecting...");
  await admin.connect();
  console.log("connecting success...");

  const topicName = "location-updates";
  const existingTopics = await admin.listTopics();

  if (existingTopics.includes(topicName)) {
    console.log(`topic "${topicName}" already exists.`);
  } else {
    await admin.createTopics({
      topics: [{ topic: topicName, numPartitions: 2 }],
    });
    console.log(`topic "${topicName}" created.`);
  }

  await admin.disconnect();
}

setup();
