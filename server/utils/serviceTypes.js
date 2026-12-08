/**
 * Job card service types with special handling.
 *
 * BODY_WASH — a wash-only visit. It still gets a job card, but it isn't a
 * mechanical service: the odometer reading is optional and there is no
 * next-service mileage.
 */
const BODY_WASH = 'Body Wash';

module.exports = { BODY_WASH };
