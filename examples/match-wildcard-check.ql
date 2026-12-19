set code = 99;

match (code) {
    case 1 | 2 | 3 {
        emit("Known");
    }
    case _ {
        emit("Wildcard Passed");
    }
    default {
        emit("Default");
    }
}
