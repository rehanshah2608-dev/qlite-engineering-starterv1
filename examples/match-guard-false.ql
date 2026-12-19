set age = 10;

match (age) {
    case x when (x > 18) {
        emit("Adult");
    }
    case x when (x >= 10) {
        emit("Guard Fallback Passed");
    }
    default {
        emit("Default");
    }
}
