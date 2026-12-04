import "./form.tsp";

namespace Forms.NEHInstitutionalProfile.Examples;

/** A small museum applying to NEH for the first time. */
const smallMuseum: NEHInstitutionalProfile = #{
  profile: #{
    operatingBudget: NEHOperatingBudget.below250k,
    fullTimeStaff: NEHStaffCount.upTo2,
    partTimeStaff: NEHStaffCount.from3To10,
    volunteers: NEHStaffCount.from11To20,
    daysOpen: NEHDaysOpen.atLeast120,
  },
  previousApplications: NEHPreviousApplications.firstToAgency,
};

/** A university that has applied to this NEH program before. */
const university: NEHInstitutionalProfile = #{
  profile: #{
    operatingBudget: NEHOperatingBudget.above2m,
    fullTimeStaff: NEHStaffCount.above20,
    partTimeStaff: NEHStaffCount.above20,
    volunteers: NEHStaffCount.upTo2,
    daysOpen: NEHDaysOpen.atLeast120,
  },
  previousApplications: NEHPreviousApplications.neither,
};
