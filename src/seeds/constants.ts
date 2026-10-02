/***
 * this is for scalability incase of testing a large number of users, 
 * tenants, api keys, and destinations at a later time
 *  */



export const SEED = {
  users: 100,
  ownerPercentage: 25,
  memberPercentage: 40,
  idlePercentage: 35,
  maxMembersPerTenant: 10,
  destinationsPerTenant: 3,
  eventsPerTenant: 500,

  DEFAULT_PASSWORD: 'Password123!',
} as const;