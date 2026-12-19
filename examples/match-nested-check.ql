set outer = 1;
set inner = 2;

match (outer) {
    case 1 {
        match (inner) {
            case 2 {
                emit("Nested Match Passed");
            }
            default {
                emit("Inner Default");
            }
        }
    }
    default {
        emit("Outer Default");
    }
}
